import { cookies } from "next/headers";
import { isAppChallenge } from "@/lib/auth/accounts";
import { APPLE_STATE_COOKIE, appleEnabled, startAppleLogin } from "@/lib/auth/apple";
import { seeOther, withQuery } from "@/lib/auth/redirect";
import { appUrl, safeNext, secureCookies } from "@/lib/auth/session";

export const runtime = "nodejs";

/** Leitet zu Apple weiter; state, nonce und Ziel merkt sich ein Cookie. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const next = safeNext(params.get("next"));
  // Gesetzt, wenn die native App den Login im System-Browser gestartet hat.
  const app = params.get("app");
  const appChallenge = isAppChallenge(app) ? app : undefined;
  if (!appleEnabled()) return seeOther(withQuery("/login", { fehler: "apple", next }));

  const { url, state, nonce } = startAppleLogin(appUrl(request));
  const secure = secureCookies();
  (await cookies()).set(APPLE_STATE_COOKIE, JSON.stringify({ state, nonce, next, appChallenge }), {
    httpOnly: true,
    // Apple schickt die Antwort per POST von appleid.apple.com zurueck. Ein
    // Lax-Cookie wuerde bei diesem seitenuebergreifenden POST fehlen.
    sameSite: secure ? "none" : "lax",
    secure,
    maxAge: 10 * 60,
    path: "/api/auth/apple",
  });
  return seeOther(url);
}
