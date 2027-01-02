import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { db } from "../db";
import { AUTH_COOKIE_MAX_AGE_S } from "./cookie";
import { addAppSignup } from "../mail/contacts";

/**
 * Nutzerkonten, Login-Links und Anmelde-Sessions.
 *
 * Tokens werden nur als SHA-256-Hash gespeichert: wer die Datenbank liest,
 * kann sich damit trotzdem nicht anmelden. Das Klartext-Token existiert nur
 * im Cookie bzw. im Link der Login-Mail.
 */

export interface User {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  /** Letzter bekannter Abo-Status, siehe lib/billing.ts. */
  premium: boolean;
  premiumCheckedAt: string | null;
  stripeCustomerId: string | null;
}

/** Wie lange ein Login-Link aus der Mail gilt. */
const LOGIN_TOKEN_TTL_MS = 30 * 60 * 1000;
/** Wie lange man angemeldet bleibt, ohne die App zu benutzen. */
export const SESSION_TTL_S = AUTH_COOKIE_MAX_AGE_S; // 180 Tage
/**
 * Wer die App benutzt, bleibt angemeldet: Ist seit der letzten Verlaengerung
 * mindestens so viel Zeit vergangen, beginnt die Laufzeit von vorn.
 */
export const SESSION_RENEW_AFTER_S = 60 * 60 * 24; // 1 Tag
/** Falsche Eingaben pro Login-Code, danach ist er verbraucht. */
const MAX_CODE_ATTEMPTS = 5;

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id                  TEXT PRIMARY KEY,
    email               TEXT NOT NULL UNIQUE,
    name                TEXT,
    google_sub          TEXT UNIQUE,
    created_at          TEXT NOT NULL,
    premium             INTEGER NOT NULL DEFAULT 0,
    premium_checked_at  TEXT,
    stripe_customer_id  TEXT
  );
  CREATE TABLE IF NOT EXISTS login_tokens (
    token_hash TEXT PRIMARY KEY,
    email      TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS auth_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);
  CREATE TABLE IF NOT EXISTS login_codes (
    email      TEXT PRIMARY KEY,
    code_hash  TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts   INTEGER NOT NULL DEFAULT 0
  );
`);

// Spalten, die nach dem ersten Release dazugekommen sind.
{
  const columns = new Set(
    (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((c) => c.name),
  );
  // Sign in with Apple: Konto-ID bei Apple und Token, um die Verbindung beim
  // Loeschen des Kontos zu trennen (verlangt Apple).
  if (!columns.has("apple_sub")) db.exec("ALTER TABLE users ADD COLUMN apple_sub TEXT");
  if (!columns.has("apple_refresh_token")) db.exec("ALTER TABLE users ADD COLUMN apple_refresh_token TEXT");
}

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
  premium: number;
  premium_checked_at: string | null;
  stripe_customer_id: string | null;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    createdAt: row.created_at,
    premium: row.premium === 1,
    premiumCheckedAt: row.premium_checked_at,
    stripeCustomerId: row.stripe_customer_id,
  };
}

function hash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

// --- Nutzer -----------------------------------------------------------------

export function getUser(id: string): User | null {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ? toUser(row) : null;
}

export function getUserByEmail(email: string): User | null {
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(normaliseEmail(email)) as UserRow | undefined;
  return row ? toUser(row) : null;
}

/**
 * Konto zur E-Mail holen oder anlegen. Google und Magic Link landen bei
 * derselben Adresse im selben Konto — beide Wege bestaetigen, dass die
 * Person das Postfach besitzt.
 */
export interface LoginProfile {
  name?: string | null;
  googleSub?: string;
  appleSub?: string;
  appleRefreshToken?: string | null;
}

export function upsertUser(email: string, profile: LoginProfile = {}): User {
  const normalised = normaliseEmail(email);
  // Apple: dasselbe Apple-Konto, auch wenn die (Relay-)Adresse gewechselt hat.
  const byApple = profile.appleSub
    ? (db.prepare("SELECT * FROM users WHERE apple_sub = ?").get(profile.appleSub) as UserRow | undefined)
    : undefined;
  const existing = byApple ?? (db.prepare("SELECT * FROM users WHERE email = ?").get(normalised) as UserRow | undefined);

  if (existing && profile.appleSub) {
    db.prepare(
      "UPDATE users SET apple_sub = ?, apple_refresh_token = COALESCE(?, apple_refresh_token), name = COALESCE(name, ?) WHERE id = ?",
    ).run(profile.appleSub, profile.appleRefreshToken ?? null, profile.name ?? null, existing.id);
    return getUser(existing.id)!;
  }

  if (existing) {
    if (profile.googleSub || (profile.name && !existing.name)) {
      db.prepare(
        "UPDATE users SET google_sub = COALESCE(google_sub, ?), name = COALESCE(name, ?) WHERE id = ?",
      ).run(profile.googleSub ?? null, profile.name ?? null, existing.id);
    }
    return getUser(existing.id)!;
  }

  const id = randomUUID();
  db.prepare(
    "INSERT INTO users (id, email, name, google_sub, apple_sub, apple_refresh_token, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(
    id,
    normalised,
    profile.name ?? null,
    profile.googleSub ?? null,
    profile.appleSub ?? null,
    profile.appleRefreshToken ?? null,
    new Date().toISOString(),
  );
  // Neue Anmeldung: in Brevo, Liste «App-Nutzer». Läuft im Hintergrund und
  // bremst oder verhindert den Login nie.
  void addAppSignup(normalised, profile.name);
  return getUser(id)!;
}

export function savePremium(userId: string, premium: boolean, stripeCustomerId?: string | null): void {
  db.prepare(
    `UPDATE users SET premium = ?, premium_checked_at = ?,
       stripe_customer_id = COALESCE(?, stripe_customer_id) WHERE id = ?`,
  ).run(premium ? 1 : 0, new Date().toISOString(), stripeCustomerId ?? null, userId);
}

export const MAX_NAME_LENGTH = 40;

/** Anzeigename in den Gruppenchats. Liefert den bereinigten Namen oder null, wenn er ungueltig ist. */
export function setUserName(userId: string, name: string): string | null {
  const cleaned = name.replace(/\s+/g, " ").trim();
  if (cleaned.length < 2 || cleaned.length > MAX_NAME_LENGTH) return null;
  db.prepare("UPDATE users SET name = ? WHERE id = ?").run(cleaned, userId);
  return cleaned;
}

// --- Login per E-Mail-Link --------------------------------------------------

/** Erzeugt einen einmaligen Login-Link-Token fuer diese Adresse. */
/**
 * Login aus der nativen App: Der Token reist ueber den Browser und den
 * App-Link (ch.lebenplus.app://) zurueck in die App. Diesen Link koennte eine
 * fremde App abfangen. Deshalb bindet die App den Token an ein Geheimnis, das
 * nur sie kennt: Beim Start schickt sie den SHA-256-Wert (base64url) mit, beim
 * Einloesen das Geheimnis selbst. Ohne das Geheimnis ist der Token wertlos.
 */
export function isAppChallenge(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

function tokenHash(token: string, appChallenge?: string | null): string {
  return hash(appChallenge ? `${token}:${appChallenge}` : token);
}

export function createLoginToken(email: string, appChallenge?: string | null): string {
  const token = newToken();
  db.prepare("DELETE FROM login_tokens WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO login_tokens (token_hash, email, expires_at) VALUES (?, ?, ?)").run(
    tokenHash(token, appChallenge),
    normaliseEmail(email),
    Date.now() + LOGIN_TOKEN_TTL_MS,
  );
  return token;
}

/**
 * Loest den Token ein (nur einmal moeglich) und liefert die E-Mail.
 * appSecret nur fuer Tokens, die an die native App gebunden sind.
 */
export function consumeLoginToken(token: string, appSecret?: string | null): string | null {
  const challenge = appSecret ? createHash("sha256").update(appSecret).digest("base64url") : null;
  const key = tokenHash(token, challenge);
  const row = db.prepare("SELECT email, expires_at FROM login_tokens WHERE token_hash = ?").get(key) as
    | { email: string; expires_at: number }
    | undefined;
  if (!row) return null;
  db.prepare("DELETE FROM login_tokens WHERE token_hash = ?").run(key);
  return row.expires_at >= Date.now() ? row.email : null;
}

// --- Login per Code aus der Mail --------------------------------------------

/**
 * Sechsstelliger Code, der zusaetzlich zum Link in der Mail steht.
 *
 * Wichtig auf dem iPhone: Der Link aus der Mail oeffnet sich in Safari oder im
 * Browser der Mail-App. Die zum Home-Bildschirm hinzugefuegte Webapp und die
 * native App haben aber eigene Cookies und bleiben dann abgemeldet. Den Code
 * tippt man genau dort ein, wo man sich anmelden will.
 *
 * Pro Adresse gilt nur der neueste Code; nach MAX_CODE_ATTEMPTS falschen
 * Versuchen ist er verbraucht (1 zu 200 000 Chance beim Raten).
 */
export function createLoginCode(email: string): string {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const normalised = normaliseEmail(email);
  db.prepare("DELETE FROM login_codes WHERE expires_at < ?").run(Date.now());
  db.prepare(
    `INSERT INTO login_codes (email, code_hash, expires_at, attempts) VALUES (?, ?, ?, 0)
     ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
  ).run(normalised, hash(`${normalised}:${code}`), Date.now() + LOGIN_TOKEN_TTL_MS);
  return code;
}

/** Prueft den Code; bei Erfolg ist er verbraucht und die E-Mail kommt zurueck. */
export function consumeLoginCode(email: string, code: string): string | null {
  const normalised = normaliseEmail(email);
  const cleaned = code.replace(/\D/g, "");
  const row = db
    .prepare("SELECT code_hash, expires_at, attempts FROM login_codes WHERE email = ?")
    .get(normalised) as { code_hash: string; expires_at: number; attempts: number } | undefined;
  if (!row || row.expires_at < Date.now() || row.attempts >= MAX_CODE_ATTEMPTS) return null;

  const given = Buffer.from(hash(`${normalised}:${cleaned}`));
  if (cleaned.length === 6 && timingSafeEqual(given, Buffer.from(row.code_hash))) {
    db.prepare("DELETE FROM login_codes WHERE email = ?").run(normalised);
    return normalised;
  }
  db.prepare("UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?").run(normalised);
  return null;
}

/** Bremst das Zuschicken von Mails an dieselbe Adresse. */
export function recentLoginTokens(email: string, withinMs: number): number {
  const row = db
    .prepare("SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND expires_at > ?")
    .get(normaliseEmail(email), Date.now() + LOGIN_TOKEN_TTL_MS - withinMs) as { n: number };
  return row.n;
}

// --- Anmelde-Sessions -------------------------------------------------------

export function createAuthSession(userId: string): string {
  const token = newToken();
  db.prepare("DELETE FROM auth_sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    hash(token),
    userId,
    Date.now() + SESSION_TTL_S * 1000,
  );
  return token;
}

export function userForSessionToken(token: string): User | null {
  const key = hash(token);
  const row = db
    .prepare("SELECT user_id, expires_at FROM auth_sessions WHERE token_hash = ?")
    .get(key) as { user_id: string; expires_at: number } | undefined;
  const now = Date.now();
  if (!row || row.expires_at < now) return null;
  // Gleitende Laufzeit: wer die App nutzt, wird nicht nach Ablauf abgemeldet.
  // Das Cookie verlaengert proxy.ts im selben Takt.
  if (row.expires_at - now < (SESSION_TTL_S - SESSION_RENEW_AFTER_S) * 1000) {
    db.prepare("UPDATE auth_sessions SET expires_at = ? WHERE token_hash = ?").run(now + SESSION_TTL_S * 1000, key);
  }
  return getUser(row.user_id);
}

export function deleteAuthSession(token: string): void {
  db.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").run(hash(token));
}

// --- Konto loeschen ---------------------------------------------------------

/** Apple-Token des Kontos, falls es mit Apple angemeldet wurde. */
export function appleRefreshToken(userId: string): string | null {
  const row = db.prepare("SELECT apple_refresh_token FROM users WHERE id = ?").get(userId) as
    | { apple_refresh_token: string | null }
    | undefined;
  return row?.apple_refresh_token ?? null;
}

/**
 * Entfernt Konto, Anmeldungen und offene Login-Links/Codes. Weitere Daten
 * (Chatverlauf, Gruppen, Push) raeumt lib/auth/delete-account.ts auf.
 */
export function deleteUserRecords(user: User): void {
  db.prepare("DELETE FROM auth_sessions WHERE user_id = ?").run(user.id);
  db.prepare("DELETE FROM login_tokens WHERE email = ?").run(user.email);
  db.prepare("DELETE FROM login_codes WHERE email = ?").run(user.email);
  db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
}
