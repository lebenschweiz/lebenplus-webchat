import { headers } from "next/headers";

/**
 * Erkennt auf dem Server, ob eine Anfrage aus der nativen App (iOS/Android)
 * kommt. Die App haengt dafuer "LebenplusApp/<Version>" an den User-Agent an
 * (appendUserAgent in capacitor.config.ts).
 *
 * Wozu: In der App zeigen wir keinen Kaufweg fuer Premium (keine Kauf-Knoepfe,
 * keine Preise, kein Stripe). Apple und Google verlangen sonst ihren eigenen
 * In-App-Kauf. Wer schon ein Abo hat, nutzt Premium in der App ganz normal
 * (App-Store-Regel 3.1.3 b, Dienste auf mehreren Plattformen).
 * Entscheidung Johannes, 2027-01-01.
 */
export const NATIVE_UA_MARKER = "LebenplusApp";

export function isNativeUserAgent(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && userAgent.includes(NATIVE_UA_MARKER));
}

/** Fuer Server Components und Route Handler. */
export async function isNativeRequest(): Promise<boolean> {
  return isNativeUserAgent((await headers()).get("user-agent"));
}
