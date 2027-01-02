import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell, { Notice, primaryButton, secondaryButton } from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { isModerator } from "@/lib/groups";
import { apnsEnabled, deviceCounts } from "@/lib/push";

export const metadata = { title: "Push-Nachricht — Lebenplus", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const input =
  "w-full rounded-xl border border-line-strong bg-surface-2 px-3.5 py-2.5 text-[15px] text-ink outline-none placeholder:text-faint focus:border-accent";

/** Push-Nachricht an alle, die die App installiert und Mitteilungen erlaubt haben. */
export default async function PushAdminPage({ searchParams }: PageProps<"/admin/push">) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin/push");
  if (!isModerator(user)) {
    return (
      <AccountShell title="Push-Nachricht">
        <Notice tone="error">Diese Seite ist nur für Moderatoren.</Notice>
        <Link href="/konto" className={primaryButton}>Zum Konto</Link>
      </AccountShell>
    );
  }
  const params = await searchParams;
  const counts = deviceCounts();

  return (
    <AccountShell title="Push-Nachricht">
      <p className="mb-4 text-sm text-muted">
        Registrierte Geräte: <strong className="text-ink">{counts.ios}</strong> iPhone,{" "}
        <strong className="text-ink">{counts.android}</strong> Android (Android folgt, sobald Firebase eingerichtet ist).
      </p>
      {!apnsEnabled() && (
        <Notice tone="error">
          Der Apple-Push-Schlüssel fehlt noch (APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY in Railway). Bis dahin wird nichts verschickt.
        </Notice>
      )}
      {params.fehler === "leer" && <Notice tone="error">Titel und Text dürfen nicht leer sein.</Notice>}
      {typeof params.gesendet === "string" && (
        <Notice tone="success">
          Gesendet: {params.gesendet}, fehlgeschlagen: {String(params.fehler_anzahl ?? 0)}, nicht erreichbar:{" "}
          {String(params.uebersprungen ?? 0)}.
        </Notice>
      )}
      <form action="/api/admin/push" method="post" className="space-y-3">
        <input name="title" required maxLength={80} placeholder="Titel, z. B. Neue Jobs in Zürich" className={input} />
        <textarea name="body" required maxLength={240} rows={3} placeholder="Text der Mitteilung" className={input} />
        <input name="path" placeholder="Öffnet beim Antippen, z. B. /gruppen/jobs (leer = Chat)" className={input} />
        <button type="submit" name="test" value="1" className={secondaryButton}>
          Nur an mich (Test)
        </button>
        <button type="submit" className={primaryButton}>
          An alle senden
        </button>
      </form>
    </AccountShell>
  );
}
