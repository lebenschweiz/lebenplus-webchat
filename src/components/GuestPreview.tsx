"use client";

import Link from "next/link";
import { BrandMark, Wordmark } from "./Brand";
import ThemeToggle from "./ThemeToggle";
import PerspectiveBooking from "./PerspectiveBooking";
import { useT } from "./LangProvider";
import { User } from "./icons";
import { TERMS_URL, PRIVACY_URL } from "@/lib/legal";
import { PREVIEW_TOPICS, PREVIEW_LOGIN_COPY, previewLogin } from "@/lib/preview";

export default function GuestPreview() {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
          <BrandMark className="h-8 w-8 shrink-0" />
          <div className="min-w-0 flex-1">
            <Wordmark height={16} className="lp-community-only" />
            <span className="lp-klassisch-only font-semibold">LebenPlus</span>
            <p className="mt-0.5 text-xs text-muted">{t("LebenPlus Community")}</p>
          </div>
          <ThemeToggle className="relative" />
          <Link href="/login" className="rounded-full border border-line-strong px-3 py-2 text-sm font-semibold transition hover:border-accent hover:text-accent">{t("Anmelden")}</Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-7 sm:px-6 sm:py-10">
        <section className="overflow-hidden rounded-[1.5rem] border border-line bg-surface shadow-[var(--shadow-md)]">
          <div className="relative flex min-h-44 items-end overflow-hidden bg-[#183e36] p-5 text-white sm:min-h-56 sm:p-7" style={{ backgroundImage: "linear-gradient(90deg,rgba(13,42,34,.91),rgba(13,42,34,.46)),url('/bilder/schweiz/brienzersee.webp')", backgroundSize: "cover", backgroundPosition: "center" }}>
            <div className="relative max-w-lg">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/90">{t("Dein Neustart in der Schweiz")}</p>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{t("Willkommen bei LebenPlus")}</h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/90 sm:text-base">{t("Orientierung und praktische Hilfe für deinen Weg in die Schweiz.")}</p>
            </div>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <div>
              <p className="text-sm font-semibold text-ink">{t("Dein kostenloser Einstieg")}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{t(PREVIEW_LOGIN_COPY)}</p>
            </div>
            <Link href="/login" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-fg hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent sm:w-auto">
              <User />{t("Kostenlos anmelden")}
            </Link>
            <p className="text-xs text-muted">{t("Per E-Mail-Code, ohne Passwort.")}</p>
          </div>
        </section>

        <div className="mt-4"><PerspectiveBooking /></div>

        <section aria-labelledby="preview-heading" className="mt-7 sm:mt-9">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="preview-heading" className="text-lg font-semibold">{t("Entdecke deine Möglichkeiten")}</h2>
            <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">{t("Vorschau")}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PREVIEW_TOPICS.map((topic) => (
              <Link key={topic.id} href={previewLogin(topic.id)} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-xl font-semibold text-accent">{topic.icon}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{t(topic.label)}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{t(topic.description)}</p>
                </div>
                <span aria-hidden="true" className="text-accent">›</span>
              </Link>
            ))}
          </div>
        </section>
        <Link href="/anleitung" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-accent">{t("So funktioniert Lebenplus")} <span aria-hidden="true">›</span></Link>
      </main>
      <footer className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-4 pb-6 pt-2 text-xs text-muted sm:px-6">
        <div className="flex gap-4">
          <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{t("AGB")}</a>
          <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{t("Datenschutz")}</a>
        </div>
        <Link href="/login?next=%2Fassistent" className="hover:text-ink">✦ {t("KI-Assistent")}</Link>
      </footer>
    </div>
  );
}
