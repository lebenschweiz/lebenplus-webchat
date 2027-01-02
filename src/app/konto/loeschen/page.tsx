import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell, { Notice, secondaryButton } from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("Konto löschen")} — Lebenplus` };
}

const dangerButton =
  "inline-flex w-full items-center justify-center gap-2 rounded-full bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700";

/** Konto loeschen, direkt in der App (verlangt Apple, Regel 5.1.1 v). */
export default async function DeleteAccountPage({ searchParams }: PageProps<"/konto/loeschen">) {
  const params = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/login?next=/konto/loeschen");
  const { t } = await getT();

  return (
    <AccountShell title={t("Konto löschen")}>
      <h2 className="text-xl font-semibold tracking-tight text-ink">{t("Konto endgültig löschen")}</h2>
      <p className="mt-1.5 mb-4 text-sm text-muted">
        {t("Angemeldet als")} <strong className="text-ink">{user.email}</strong>
      </p>
      <ul className="mb-6 list-disc space-y-1.5 pl-5 text-sm text-muted">
        <li>{t("Dein Konto und deine Anmeldungen werden gelöscht.")}</li>
        <li>{t("Dein Chatverlauf und deine Beiträge in den Chatgruppen werden gelöscht.")}</li>
        <li>{t("Ein laufendes Abo wird sofort beendet, es wird nichts mehr abgebucht.")}</li>
        <li>{t("Das lässt sich nicht rückgängig machen.")}</li>
      </ul>

      {params.fehler === "bestaetigen" && (
        <Notice tone="error">{t("Bitte bestätige, dass du dein Konto löschen willst.")}</Notice>
      )}

      <form action="/api/konto/loeschen" method="post" className="space-y-4">
        <label className="flex items-start gap-3 text-sm text-ink">
          <input type="checkbox" name="bestaetigt" value="ja" required className="mt-0.5 h-4 w-4" />
          {t("Ja, ich will mein Konto mit allen Daten löschen.")}
        </label>
        <button type="submit" className={dangerButton}>
          {t("Konto löschen")}
        </button>
      </form>
      <Link href="/konto" className={`${secondaryButton} mt-3`}>
        {t("Abbrechen")}
      </Link>
    </AccountShell>
  );
}
