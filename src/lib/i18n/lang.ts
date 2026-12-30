/**
 * Sprache der App. Deutsch ist Standard; /en schaltet auf Englisch, /ru auf
 * Russisch (nur per Link, nicht im Menü angeboten), /de zurück.
 * Die Wahl liegt im Cookie lp_lang und gilt für Chat, Login, Konto, Gruppen
 * und die Tools (dort per automatischer Übersetzung, siehe lib/tools.ts).
 */
export type Lang = "de" | "en" | "ru";

export const LANGS: Lang[] = ["de", "en", "ru"];
export const LANG_COOKIE = "lp_lang";

export function parseLang(value: string | null | undefined): Lang {
  return value === "ru" || value === "en" ? value : "de";
}

/** Liest die Sprache aus einem Cookie-Header (für Route Handler mit rohem Request). */
export function langFromCookieHeader(header: string | null): Lang {
  const match = header?.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([^;]+)`));
  return parseLang(match?.[1]);
}
