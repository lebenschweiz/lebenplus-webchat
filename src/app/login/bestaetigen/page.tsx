import AccountShell, { primaryButton, secondaryButton } from "@/components/AccountShell";
import { ConfirmLogin } from "@/components/NativeLogin";
import { safeNext } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("Anmeldung bestätigen")} — Lebenplus` };
}

/**
 * Ziel des Links aus der Login-Mail. Meldet noch nicht an, sondern zeigt einen
 * Button: Mail-Scanner rufen Links vorab auf und wuerden den einmaligen
 * Token sonst verbrauchen, bevor der Mensch klickt.
 */
export default async function ConfirmPage({ searchParams }: PageProps<"/login/bestaetigen">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const next = safeNext(params.next);
  const fromApp = params.app === "1";
  const auto = params.auto === "1";
  const { t } = await getT();

  return (
    <AccountShell title={t("Anmelden")}>
      <h2 className="text-xl font-semibold tracking-tight text-ink">{t("Fast geschafft")}</h2>
      <p className="mt-1.5 mb-6 text-sm text-muted">{t("Ein Klick noch, dann bist du angemeldet.")}</p>
      <ConfirmLogin
        token={token}
        next={next}
        fromApp={fromApp}
        auto={auto}
        buttonClass={primaryButton}
        secondaryClass={secondaryButton}
      />
    </AccountShell>
  );
}
