import { createPrivateKey, randomBytes, sign } from "node:crypto";

/**
 * "Mit Apple anmelden" (Sign in with Apple) als Web-Flow, ohne Dependency.
 *
 * Apple verlangt diesen Login in der iPhone-App, weil dort auch "Mit Google
 * anmelden" angeboten wird (App-Store-Regel 4.8). Er laeuft wie Google im
 * Browser bzw. in der App im System-Browser und funktioniert so auch auf der
 * Website und unter Android.
 *
 * Braucht aus dem Apple-Entwicklerkonto (Certificates, Identifiers & Profiles):
 * - APPLE_CLIENT_ID: die Services ID (z. B. ch.lebenplus.app.signin), mit
 *   Domain app.lebenplus-community.ch und Return-URL
 *   `<APP_URL>/api/auth/apple/callback`
 * - APPLE_TEAM_ID: Team-ID (10 Zeichen, oben rechts im Entwicklerkonto)
 * - APPLE_KEY_ID und APPLE_PRIVATE_KEY: Schluessel mit "Sign in with Apple";
 *   APPLE_PRIVATE_KEY ist der Inhalt der .p8-Datei (Zeilenumbrueche duerfen
 *   als \n geschrieben sein).
 */

const AUTHORIZE_URL = "https://appleid.apple.com/auth/authorize";
const TOKEN_URL = "https://appleid.apple.com/auth/token";
const REVOKE_URL = "https://appleid.apple.com/auth/revoke";
const ISSUER = "https://appleid.apple.com";

/** Kurzlebiges Cookie mit state, nonce und Ziel waehrend des Logins. */
export const APPLE_STATE_COOKIE = "lp_apple";

export function appleEnabled(): boolean {
  return Boolean(
    process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY,
  );
}

export function appleCallbackUrl(base: string): string {
  return `${base}/api/auth/apple/callback`;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

/**
 * Apple will statt eines festen Client-Secrets ein kurz gueltiges JWT, das
 * mit dem .p8-Schluessel (ES256) signiert ist.
 */
export function appleClientSecret(now = Math.floor(Date.now() / 1000)): string {
  const header = { alg: "ES256", kid: process.env.APPLE_KEY_ID };
  const payload = {
    iss: process.env.APPLE_TEAM_ID,
    iat: now,
    exp: now + 5 * 60,
    aud: ISSUER,
    sub: process.env.APPLE_CLIENT_ID,
  };
  const data = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const key = createPrivateKey(process.env.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n"));
  const signature = sign("sha256", Buffer.from(data), { key, dsaEncoding: "ieee-p1363" });
  return `${data}.${base64url(signature)}`;
}

export interface AppleStart {
  url: string;
  state: string;
  nonce: string;
}

export function startAppleLogin(base: string): AppleStart {
  const state = randomBytes(16).toString("base64url");
  const nonce = randomBytes(16).toString("base64url");
  const params = new URLSearchParams({
    client_id: process.env.APPLE_CLIENT_ID!,
    redirect_uri: appleCallbackUrl(base),
    response_type: "code",
    // Mit name/email schickt Apple die Antwort als POST (form_post).
    response_mode: "form_post",
    scope: "name email",
    state,
    nonce,
  });
  return { url: `${AUTHORIZE_URL}?${params}`, state, nonce };
}

export interface AppleProfile {
  sub: string;
  email: string;
  /** Bei "E-Mail verbergen" eine Adresse @privaterelay.appleid.com. */
  privateRelay: boolean;
  refreshToken: string | null;
}

/** Inhalt eines JWT ohne Signaturpruefung (siehe Kommentar unten). */
function jwtPayload(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) throw new Error("Apple-ID-Token ungueltig");
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<string, unknown>;
}

/**
 * Tauscht den Code gegen Tokens und liest daraus Konto und E-Mail.
 *
 * Das ID-Token kommt hier direkt von Apples Token-Endpunkt (TLS, mit unserem
 * signierten Client-Secret), nicht ueber den Browser. Nach OpenID Connect
 * (Core 3.1.3.7) reicht dann die Pruefung von Aussteller, Empfaenger, Ablauf
 * und nonce, die Signatur muss nicht zusaetzlich geprueft werden.
 */
export async function finishAppleLogin(base: string, code: string, nonce: string): Promise<AppleProfile> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.APPLE_CLIENT_ID!,
      client_secret: appleClientSecret(),
      code,
      grant_type: "authorization_code",
      redirect_uri: appleCallbackUrl(base),
    }),
  });
  if (!response.ok) {
    throw new Error(`Apple-Token fehlgeschlagen (${response.status}): ${await response.text()}`);
  }
  const tokens = (await response.json()) as { id_token?: string; refresh_token?: string };
  if (!tokens.id_token) throw new Error("Apple hat kein ID-Token geliefert");

  const claims = jwtPayload(tokens.id_token);
  if (claims.iss !== ISSUER) throw new Error("Apple-ID-Token: falscher Aussteller");
  if (claims.aud !== process.env.APPLE_CLIENT_ID) throw new Error("Apple-ID-Token: falscher Empfaenger");
  if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) throw new Error("Apple-ID-Token abgelaufen");
  if (claims.nonce !== nonce) throw new Error("Apple-ID-Token: nonce passt nicht");

  const email = typeof claims.email === "string" ? claims.email : null;
  // Apple liefert die Werte teils als Text ("true"), teils als Boolean.
  const verified = claims.email_verified === true || claims.email_verified === "true";
  if (!email || !verified || typeof claims.sub !== "string") {
    throw new Error("Apple-Konto ohne bestaetigte E-Mail-Adresse");
  }
  return {
    sub: claims.sub,
    email,
    privateRelay: claims.is_private_email === true || claims.is_private_email === "true",
    refreshToken: tokens.refresh_token ?? null,
  };
}

/**
 * Beim Loeschen eines Kontos die Verbindung zu Apple trennen. Apple verlangt
 * das fuer Konten, die mit Apple angemeldet wurden. Wirft nie.
 */
export async function revokeAppleToken(refreshToken: string): Promise<void> {
  if (!appleEnabled()) return;
  try {
    const response = await fetch(REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.APPLE_CLIENT_ID!,
        client_secret: appleClientSecret(),
        token: refreshToken,
        token_type_hint: "refresh_token",
      }),
    });
    if (!response.ok) console.error(`Apple-Revoke fehlgeschlagen (${response.status}): ${await response.text()}`);
  } catch (error) {
    console.error("Apple-Revoke fehlgeschlagen:", error);
  }
}

/** Der Name kommt nur beim allerersten Login als Formularfeld "user". */
export function appleNameFromForm(raw: FormDataEntryValue | null): string | null {
  if (typeof raw !== "string") return null;
  try {
    const user = JSON.parse(raw) as { name?: { firstName?: string; lastName?: string } };
    const name = [user.name?.firstName, user.name?.lastName].filter(Boolean).join(" ").trim();
    return name || null;
  } catch {
    return null;
  }
}
