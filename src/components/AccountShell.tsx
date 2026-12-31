import Link from "next/link";
import { BrandMark } from "./Brand";
import ThemeToggle from "./ThemeToggle";
import { TERMS_URL, PRIVACY_URL } from "@/lib/legal";
import { getT } from "@/lib/i18n/server";

/**
 * Rahmen fuer Login- und Kontoseite: gleiche Farben und Kopfzeile wie der
 * Chat, damit der Wechsel nicht wie eine fremde Seite wirkt.
 */
export default async function AccountShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <div className="lp-photo lp-photo-berge flex min-h-dvh flex-col bg-bg">
      <header className="border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="shrink-0"
            aria-label={t("Zurück zum Chat")}
          >
          <BrandMark size={36} />
        </Link>
          <h1 className="flex-1 truncate text-[15px] font-semibold tracking-tight text-ink">{title}</h1>
          <ThemeToggle />
          <Link href="/" className="text-sm font-medium text-accent hover:text-accent-hover">
            {t("Zum Chat")}
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-12">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-md)] sm:p-8">{children}</div>
        <nav aria-label={t("AGB")} className="mt-4 flex justify-center gap-4 text-xs text-muted">
          <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{t("AGB")}</a>
          <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{t("Datenschutz")}</a>
        </nav>
      </main>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: React.ReactNode }) {
  const styles = {
    info: "bg-accent-soft text-ink",
    error: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    success: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  }[tone];
  return <p className={`mb-5 rounded-lg px-3 py-2.5 text-sm ${styles}`}>{children}</p>;
}

export const primaryButton =
  "inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover";
export const secondaryButton =
  "inline-flex w-full items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:border-accent hover:text-accent";
