"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "./icons";
import { THEME_KEY, type ThemeChoice } from "@/lib/theme";

const NEXT: Record<ThemeChoice, ThemeChoice> = { auto: "light", light: "dark", dark: "auto" };
const LABEL: Record<ThemeChoice, string> = {
  auto: "Farbmodus: automatisch (wie das Gerät)",
  light: "Farbmodus: hell",
  dark: "Farbmodus: dunkel",
};

declare global {
  interface Window {
    __lpApplyTheme?: () => void;
  }
}

/** Schaltet reihum: Automatisch → Hell → Dunkel. */
export default function ThemeToggle({ className = "grid" }: { className?: string }) {
  // Erst nach dem Laden bekannt (localStorage); bis dahin neutral "auto".
  const [choice, setChoice] = useState<ThemeChoice>("auto");

  useEffect(() => {
    const stored = document.documentElement.dataset.themeChoice as ThemeChoice | undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmaliges Übernehmen aus dem DOM
    if (stored && stored in NEXT) setChoice(stored);
  }, []);

  function cycle() {
    const next = NEXT[choice];
    try {
      if (next === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      // Speicher gesperrt (z. B. strenger Privatmodus): dann bleibt es beim Gerätemodus.
    }
    window.__lpApplyTheme?.();
    setChoice(next);
  }

  return (
    <button
      type="button"
      onClick={cycle}
      title={LABEL[choice]}
      aria-label={LABEL[choice]}
      className={`${className} h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink`}
    >
      {choice === "auto" ? <Monitor /> : choice === "light" ? <Sun /> : <Moon />}
    </button>
  );
}
