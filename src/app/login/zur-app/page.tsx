import AccountShell, { primaryButton } from "@/components/AccountShell";
import { ReturnToApp } from "@/components/NativeLogin";
import { safeNext } from "@/lib/auth/session";

export const metadata = { title: "Zurück zur App — Lebenplus" };

/**
 * Endpunkt des Google-Logins, wenn er aus der nativen App gestartet wurde:
 * Der System-Browser springt von hier zurueck in die App. Der Token taugt nur
 * zusammen mit dem Geheimnis, das in der App liegt.
 */
export default async function ReturnToAppPage({ searchParams }: PageProps<"/login/zur-app">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const next = safeNext(params.next);

  return (
    <AccountShell title="Anmelden">
      <h2 className="text-xl font-semibold tracking-tight text-ink">Angemeldet</h2>
      <p className="mt-1.5 mb-6 text-sm text-muted">Du wirst gleich zurück in die Lebenplus-App geleitet.</p>
      <ReturnToApp token={token} next={next} className={primaryButton} />
    </AccountShell>
  );
}
