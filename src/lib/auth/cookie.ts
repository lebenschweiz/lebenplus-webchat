/**
 * Name und Optionen des Anmelde-Cookies. Eigene Datei ohne Datenbank-Import,
 * damit auch src/proxy.ts sie nutzen kann.
 */
export const AUTH_COOKIE = "lp_auth";

/** Wie lange das Cookie haelt; muss zu SESSION_TTL_S in accounts.ts passen. */
export const AUTH_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 180; // 180 Tage

/** Secure-Cookies, sobald die App unter https laeuft. */
export function secureCookies(): boolean {
  if (process.env.APP_URL) return process.env.APP_URL.startsWith("https://");
  return Boolean(process.env.RAILWAY_PUBLIC_DOMAIN) || process.env.NODE_ENV === "production";
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: secureCookies(),
    maxAge: AUTH_COOKIE_MAX_AGE_S,
    path: "/",
  };
}
