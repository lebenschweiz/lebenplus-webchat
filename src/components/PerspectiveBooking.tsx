"use client";

import { ExternalLink } from "./icons";
import { useT } from "./LangProvider";

/** Public service page already used by the LebenPlus assistant, not a gated app tool. */
export const PERSPECTIVE_BOOKING_URL = "https://lebenplus-community.ch/gespraech/";

export default function PerspectiveBooking({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <a href={PERSPECTIVE_BOOKING_URL} target="_blank" rel="noopener noreferrer"
      className={`group flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line-strong bg-surface px-3 py-3 text-left text-ink transition hover:border-accent focus-visible:outline-2 focus-visible:outline-accent sm:px-4 ${className}`}>
      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M16 3v4M8 3v4M3 10h18" /><path d="m9 15 2 2 4-4" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-snug">{t("Perspektivgespräch buchen")}</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted">{t("Kostenlos und unverbindlich mit dem LebenPlus-Team.")}</span>
      </span>
      <span className="shrink-0 text-accent"><ExternalLink /></span>
    </a>
  );
}
