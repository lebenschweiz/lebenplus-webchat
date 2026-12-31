import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell, { primaryButton } from "@/components/AccountShell";
import { currentUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";
import { GROUPS, groupAccess } from "@/lib/groups";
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
      <ul className="flex flex-col gap-2">
        {GROUPS.map((group) => {
          const access = groupAccess(group, user, premium);
          return (
            <li key={group.slug}>
              <Link
                href={`/gruppen/${group.slug}`}
                className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 transition hover:border-accent"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-ink">{t(group.name)}</p>
                  <p className="truncate text-xs text-muted">{t(group.description)}</p>
                </div>
                {access === "premium" && (
                  <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">{t("mit Abo")}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </AccountShell>
  );
}
