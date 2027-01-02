import Link from "next/link";
import AccountShell, { primaryButton } from "@/components/AccountShell";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("Konto gelöscht")} — Lebenplus` };
}

export default async function AccountDeletedPage() {
  const { t } = await getT();
  return (
    <AccountShell title={t("Konto gelöscht")}>
      <h2 className="text-xl font-semibold tracking-tight text-ink">{t("Dein Konto ist gelöscht")}</h2>
      <p className="mt-1.5 mb-6 text-sm text-muted">
        {t("Alle Daten zu deinem Konto sind entfernt. Du kannst dich jederzeit neu anmelden.")}
      </p>
      <Link href="/" className={primaryButton}>
        {t("Zur Startseite")}
      </Link>
    </AccountShell>
  );
}
