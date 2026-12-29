import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, authCookieOptions } from "@/lib/auth/cookie";

/**
 * Angemeldet bleiben: Bei jedem Seitenaufruf beginnt die Laufzeit des
 * Anmelde-Cookies von vorn. Ob die Sitzung gueltig ist, prueft weiterhin der
 * Server (die Datenbank verlaengert sie im selben Zug, siehe accounts.ts).
 *
 * /api ist ausgenommen, damit sich Abmelden und Cookie-Verlaengerung nicht in
 * die Quere kommen.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (token && request.method === "GET") {
    response.cookies.set(AUTH_COOKIE, token, authCookieOptions());
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|woff2?)$).*)",
      has: [{ type: "cookie", key: "lp_auth" }],
    },
  ],
};
