import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AccountShell, { Notice, primaryButton } from "@/components/AccountShell";
import GroupChat from "@/components/GroupChat";
import { MAX_NAME_LENGTH } from "@/lib/auth/accounts";
import { authorizeGroup } from "@/lib/auth/group";
import { isModerator, recentMessages } from "@/lib/groups";
import { getT } from "@/lib/i18n/server";
import { isNativeRequest } from "@/lib/native-request";

export default async function GroupPage({ params, searchParams }: PageProps<"/gruppen/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;
  const { group, user, access } = await authorizeGroup(slug);
  if (!group) notFound();
  const path = `/gruppen/${group.slug}`;
  if (access === "login" || !user) redirect(`/login?next=${encodeURIComponent(path)}`);
  const { t } = await getT();
  const name = t(group.name);

  if (access === "premium") {
    return (
      <AccountShell title={name}>
        <p className="mb-5 text-sm text-muted">
          {t("Die Gruppe")} <strong className="text-ink">{name}</strong> {t("ist für Lebenplus-Mitglieder mit Abo.")}
        </p>
        {/* In der App kein Kaufweg (App-Store-Regeln). */}
        {(await isNativeRequest()) ? (
          <Link href="/gruppen" className={primaryButton}>
            {t("Zu den Chatgruppen")}
          </Link>
        ) : (
          <Link href="/konto" className={primaryButton}>
            {t("Abo abschließen")}
          </Link>
        )}
      </AccountShell>
    );
  }

  // Ohne Google-Login fehlt der Name; in der Gruppe soll niemand seine E-Mail zeigen muessen.
  if (!user.name) {
    return (
      <AccountShell title={name}>
        {query.fehler === "name" && (
          <Notice tone="error">{t("Der Name muss 2 bis {max} Zeichen lang sein.").replace("{max}", String(MAX_NAME_LENGTH))}</Notice>
        )}
        <p className="mb-5 text-sm text-muted">
          {t("Wie sollen dich die anderen in den Gruppen sehen? Deine E-Mail-Adresse bleibt privat.")}
        </p>
        <form action="/api/konto/name" method="post" className="flex flex-col gap-3">
          <input type="hidden" name="next" value={path} />
          <input
            name="name"
            required
            minLength={2}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="nickname"
            placeholder={t("Vorname oder Spitzname")}
            className="rounded-full border border-line-strong bg-surface px-4 py-2.5 text-[15px] text-ink outline-none focus:border-accent"
          />
          <button type="submit" className={primaryButton}>
            {t("Weiter zur Gruppe")}
          </button>
        </form>
      </AccountShell>
    );
  }

  return (
    <GroupChat
      group={{ slug: group.slug, name, description: t(group.description) }}
      initialMessages={recentMessages(group.slug)}
      me={{ id: user.id, moderator: isModerator(user) }}
    />
  );
}
