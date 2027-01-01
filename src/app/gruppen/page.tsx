import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell, { primaryButton } from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";
import { GROUPS, groupAccess, groupParticipantCounts } from "@/lib/groups";
import GroupOverviewList from "@/components/GroupOverviewList";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("Chatgruppen")} — Lebenplus` };
}

export default async function GroupsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/gruppen");
  const premium = await isPremium(user);
  const { t } = await getT();

  return (
    <AccountShell title={t("Chatgruppen")}>
      <p className="mb-5 text-sm text-muted">
        {t("Tausch dich mit anderen aus, die denselben Weg in die Schweiz gehen. Die Gruppen ersetzen die bisherigen Telegram-Gruppen.")}
      </p>
      <Link href="/assistent" className={`${primaryButton} mb-4`}>✦ {t("KI-Assistent")}</Link>
      <GroupOverviewList
        groups={GROUPS.map(group => ({
          slug: group.slug,
          name: t(group.name),
          description: t(group.description),
          locked: groupAccess(group, user, premium) === "premium",
        }))}
        initialCounts={groupParticipantCounts()}
      />
    </AccountShell>
  );
}
