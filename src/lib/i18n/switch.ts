import { LANG_COOKIE, type Lang } from "./lang";

/**
 * /ru und /de: Sprache merken (1 Jahr) und weiter zum Chat bzw. zu ?next=…
 * Nur eigene Pfade als Ziel, damit der Link nicht als Weiterleitung auf
 * fremde Seiten missbraucht werden kann.
 */
export function switchLanguage(request: Request, lang: Lang): Response {
  const next = new URL(request.url).searchParams.get("next");
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const cookie = [
    `${LANG_COOKIE}=${lang}`,
    "Path=/",
    `Max-Age=${60 * 60 * 24 * 365}`,
    "SameSite=Lax",
  ].join("; ");
  return new Response(null, {
    status: 307,
    headers: { Location: target, "Set-Cookie": cookie, "Cache-Control": "no-store" },
  });
}
