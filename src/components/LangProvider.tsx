"use client";

import { createContext, useCallback, useContext } from "react";
import type { Lang } from "@/lib/i18n/lang";
import { translate } from "@/lib/i18n/ui";

const LangContext = createContext<Lang>("de");

/** Gibt die Sprache (aus dem Cookie, gelesen im Root-Layout) an Client-Komponenten weiter. */
export default function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

/** t("Deutscher Text") liefert die Übersetzung der aktuellen Sprache. */
export function useT(): (de: string) => string {
  const lang = useLang();
  return useCallback((de: string) => translate(lang, de), [lang]);
}
