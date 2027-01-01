import Link from "next/link";
import { redirect } from "next/navigation";
import AssistantChat from "@/components/AssistantChat";
import AccountShell, { primaryButton } from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";
import { getT } from "@/lib/i18n/server";
import { assistantEnabled, membersAllowed } from "@/lib/assistant/config";
import { isNativeRequest } from "@/lib/native-request";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t("KI-Assistent") + " – LebenPlus", robots: { index: false, follow: false } };
}
export default async function AssistantPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/assistent");
  const { t } = await getT();
  if (!membersAllowed() && !(await isPremium(user))) return (
    <AccountShell title={t("KI-Assistent")}>
      <p className="mb-4 text-sm text-muted">{t("Der KI-Assistent ist für Premium-Mitglieder verfügbar.")}</p>
      {/* In der App kein Kaufweg (App-Store-Regeln). */}
      {(await isNativeRequest())
        ? <Link href="/" className={primaryButton}>{t("Zum Chat")}</Link>
        : <Link href="/konto" className={primaryButton}>{t("Premium freischalten")}</Link>}
    </AccountShell>
  );
  return <AssistantChat enabled={assistantEnabled()} />;
}
