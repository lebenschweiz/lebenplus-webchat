import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell, { Notice, primaryButton, secondaryButton } from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { isPremium, simulationAllowed, stripeEnabled } from "@/lib/billing";
import { isModerator } from "@/lib/groups";
import { TOOLS } from "@/lib/tools";
import { getT } from "@/lib/i18n/server";
import { isNativeRequest } from "@/lib/native-request";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("Dein Konto")} — Lebenplus` };
}

const ERRORS: Record<string, string> = {
  loeschen: "Das Konto konnte nicht gelöscht werden. Bitte versuch es nochmal.",
  checkout: "Die Zahlungsseite konnte nicht geöffnet werden. Bitte versuch es gleich nochmal.",
  portal: "Die Abo-Verwaltung ist gerade nicht erreichbar. Bitte versuch es später nochmal.",
};

export default async function AccountPage({ searchParams }: PageProps<"/konto">) {
  const params = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/login?next=/konto");
  const { t } = await getT();
  // In der App kein Kaufweg (App-Store-Regeln), siehe lib/native-request.ts.
  const native = await isNativeRequest();

  // Direkt nach dem Bezahlen am Cache vorbei bei Stripe nachfragen.
  const justPaid = params.bezahlt === "1";
  const premium = await isPremium(user, { force: justPaid });
  const error = typeof params.fehler === "string" && ERRORS[params.fehler] ? t(ERRORS[params.fehler]) : null;

  return (
    <AccountShell title={t("Dein Konto")}>
      <p className="text-xs font-medium uppercase tracking-wide text-faint">{t("Angemeldet als")}</p>
      <p className="mt-0.5 mb-6 truncate text-[15px] font-medium text-ink">{user.email}</p>

      {error && <Notice tone="error">{error}</Notice>}
      {typeof params.tool === "string" && !premium && (
        <Notice>
          <strong className="block">{t("Premium freischalten")}</strong>
          {TOOLS[params.tool]
            ? `„${TOOLS[params.tool].title}“ ${t("ist ein Premium-Tool. Mit dem Abo nutzt du es und alle anderen Premium-Inhalte.")}`
            : t("Dieses Tool ist für Mitglieder mit Abo.")}
        </Notice>
      )}
      {params.simulation === "1" && !native && (
        <Notice>
          {simulationAllowed() ? (
            <>
              Stripe ist noch nicht eingerichtet (Simulationsmodus). Zum Testen gilt jede Adresse auf <code>@test.*</code>{" "}
              als zahlend.
            </>
          ) : (
            <>{t("Die Bezahlung ist noch nicht eingerichtet. Bitte versuche es später noch einmal.")}</>
          )}
        </Notice>
      )}
      {justPaid && !premium && (
        <Notice>
          {t("Danke! Deine Zahlung wird noch verarbeitet. Lade die Seite in einem Moment neu, dann ist dein Zugang aktiv.")}
        </Notice>
      )}

      {premium ? (
        <>
          <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <strong className="block text-[15px]">{t("Premium aktiv ✅")}</strong>
            {t("Du hast Zugriff auf alle Inhalte im Chat.")}
          </div>
          <Link href="/" className={primaryButton}>
            {t("Zum Chat")}
          </Link>
          <Link href="/gruppen" className={`${secondaryButton} mt-3`}>
            {t("Zu den Chatgruppen")}
          </Link>
          <Link href="/assistent" className={`${secondaryButton} mt-3`}>✦ {t("KI-Assistent")}</Link>
          {!native && stripeEnabled() && user.stripeCustomerId && (
            <form action="/api/billing/portal" method="post" className="mt-3">
              <button type="submit" className={secondaryButton}>
                {t("Abo verwalten")}
              </button>
            </form>
          )}
        </>
      ) : (
        <>
          <div className="mb-6 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
            <strong className="block text-[15px] text-ink">{t("Noch kein aktives Abo")}</strong>
            {native
              ? t("Mitgliederinhalte wie der Bewilligungsguide, die Netzwerk-Events und die Chatgruppen der Community sind für Mitglieder mit aktivem Abo.")
              : t("Mit einem Abo schaltest du alle Mitgliederinhalte im Chat frei, zum Beispiel den Bewilligungsguide, die Netzwerk-Events, die persönliche Beratung und die Chatgruppen der Community.")}
          </div>
          {native ? (
            <Link href="/" className={primaryButton}>
              {t("Zum Chat")}
            </Link>
          ) : (
            <>
              <form action="/api/billing/checkout" method="post">
                <button type="submit" className={primaryButton}>
                  {t("Premium freischalten")}
                </button>
              </form>
              <p className="mt-3 text-xs text-faint">
                {t("Schon bezahlt, zum Beispiel über Telegram? Dann melde dich mit derselben E-Mail-Adresse an, die du beim Bezahlen angegeben hast.")}
              </p>
            </>
          )}
        </>
      )}

      {isModerator(user) && (
        <>
          <Link href="/admin/analytics" className={`${secondaryButton} mt-3`}>Analytics · Leads &amp; Lebensläufe</Link>
          <Link href="/admin/flows" className={`${secondaryButton} mt-3`}>Prozessboard (Chat-Flows bearbeiten)</Link>
          <Link href="/admin/push" className={`${secondaryButton} mt-3`}>Push-Nachricht an die App senden</Link>
        </>
      )}

      <form action="/api/auth/logout" method="post" className="mt-8 border-t border-line pt-5 text-center">
        <button type="submit" className="text-sm text-muted hover:text-ink">
          {t("Abmelden")}
        </button>
      </form>
      <p className="mt-4 text-center">
        <Link href="/konto/loeschen" className="text-xs text-faint underline hover:text-ink">
          {t("Konto löschen")}
        </Link>
      </p>
    </AccountShell>
  );
}
