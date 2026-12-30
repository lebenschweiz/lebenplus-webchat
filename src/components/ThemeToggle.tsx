"use client";

import { useEffect, useRef, useState } from "react";
import { Palette } from "./icons";
import { useLang, useT } from "./LangProvider";
import type { Lang } from "@/lib/i18n/lang";
import {
  BG_KEY,
  DEFAULT_BG,
  DEFAULT_STYLE,
  DEFAULT_THEME,
  STYLE_KEY,
  THEME_KEY,
  type BgChoice,
  type StyleChoice,
  type ThemeChoice,
} from "@/lib/theme";

const STYLES: { value: StyleChoice; label: string }[] = [
  { value: "community", label: "Community" },
  { value: "klassisch", label: "Klassisch" },
];
const MODES: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Hell" },
  { value: "dark", label: "Dunkel" },
  { value: "auto", label: "Automatisch" },
];
const BACKGROUNDS: { value: BgChoice; label: string }[] = [
  { value: "foto", label: "Foto" },
  { value: "ohne", label: "Ohne Bild" },
];

declare global {
  interface Window {
    __lpApplyTheme?: () => void;
  }
}

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Speicher gesperrt (z. B. strenger Privatmodus): dann gilt der Standard.
  }
}

/** Knopf "Darstellung": Design (Community/Klassisch), Modus (Hell/Dunkel/Automatisch) und Hintergrund (Foto/ohne). */
export default function ThemeToggle({ className = "relative" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<StyleChoice>(DEFAULT_STYLE);
  const [mode, setMode] = useState<ThemeChoice>(DEFAULT_THEME[DEFAULT_STYLE]);
  const [bg, setBg] = useState<BgChoice>(DEFAULT_BG);
  const ref = useRef<HTMLDivElement>(null);
  const t = useT();
  const lang = useLang();
  const tr = <T extends string>(options: { value: T; label: string }[]) => options.map((o) => ({ ...o, label: t(o.label) }));

  // Erst nach dem Laden bekannt (localStorage); das Skript im <head> hat es schon ans <html> geschrieben.
  useEffect(() => {
    const d = document.documentElement.dataset;
    /* eslint-disable react-hooks/set-state-in-effect -- einmaliges Übernehmen aus dem DOM */
    if (d.style === "community" || d.style === "klassisch") setStyle(d.style);
    if (d.themeChoice === "auto" || d.themeChoice === "light" || d.themeChoice === "dark") setMode(d.themeChoice);
    if (d.bg === "foto" || d.bg === "ohne") setBg(d.bg);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  function chooseStyle(next: StyleChoice) {
    store(STYLE_KEY, next === DEFAULT_STYLE ? null : next);
    setStyle(next);
    window.__lpApplyTheme?.();
    // Ohne eigene Wahl gilt der Standardmodus des jeweiligen Designs.
    const choice = document.documentElement.dataset.themeChoice as ThemeChoice | undefined;
    if (choice) setMode(choice);
  }

  function chooseMode(next: ThemeChoice) {
    store(THEME_KEY, next);
    setMode(next);
    window.__lpApplyTheme?.();
  }

  function chooseBg(next: BgChoice) {
    store(BG_KEY, next === DEFAULT_BG ? null : next);
    setBg(next);
    window.__lpApplyTheme?.();
  }

  return (
    <div ref={ref} className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={t("Darstellung")}
        aria-label={t("Darstellung")}
        aria-expanded={open}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
      >
        <Palette />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={t("Darstellung")}
          className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-line bg-surface p-3 text-ink shadow-[var(--shadow-lg)]"
        >
          <Group label={t("Design")} options={tr(STYLES)} value={style} onChange={chooseStyle} />
          <Group label={t("Modus")} options={tr(MODES)} value={mode} onChange={chooseMode} />
          <Group label={t("Hintergrund")} options={tr(BACKGROUNDS)} value={bg} onChange={chooseBg} />
          <LanguageGroup label={t("Sprache")} value={lang} />
        </div>
      )}
    </div>
  );
}

function Group<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mb-2 last:mb-0">
      <legend className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-faint">{label}</legend>
      <div className="flex gap-1 rounded-xl bg-surface-2 p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-lg px-2 py-1.5 text-[13px] font-medium transition ${
              value === option.value ? "bg-surface text-ink shadow-[var(--shadow-sm)]" : "text-muted hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Sprache wechseln: /de bzw. /ru merken die Wahl im Cookie und kehren auf diese Seite zurück. */
function LanguageGroup({ label, value }: { label: string; value: Lang }) {
  // Russisch gibt es nur über den Link /ru; angeboten wird es nur dem, der schon auf Russisch ist.
  const options: { value: Lang; label: string }[] = [
    { value: "de", label: "Deutsch" },
    { value: "en", label: "English" },
    ...(value === "ru" ? [{ value: "ru" as const, label: "Русский" }] : []),
  ];
  return (
    <fieldset className="mb-2 last:mb-0">
      <legend className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-faint">{label}</legend>
      <div className="flex gap-1 rounded-xl bg-surface-2 p-1">
        {options.map((option) => (
          <a
            key={option.value}
            href={`/${option.value}?next=${encodeURIComponent(currentPath())}`}
            aria-current={value === option.value ? "true" : undefined}
            className={`flex-1 rounded-lg px-2 py-1.5 text-center text-[13px] font-medium transition ${
              value === option.value ? "bg-surface text-ink shadow-[var(--shadow-sm)]" : "text-muted hover:text-ink"
            }`}
          >
            {option.label}
          </a>
        ))}
      </div>
    </fieldset>
  );
}

function currentPath(): string {
  return typeof window === "undefined" ? "/" : window.location.pathname + window.location.search;
}
