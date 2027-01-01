"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GroupParticipantCounts } from "@/lib/groups";
import { useLang, useT } from "./LangProvider";
import { Users } from "./icons";

interface OverviewGroup { slug: string; name: string; description: string; locked: boolean }
const REFRESH_MS = 10_000;

/** Poll the actual server-side aggregate while the overview is visible. */
export default function GroupOverviewList({ groups, initialCounts }: {
  groups: OverviewGroup[];
  initialCounts: GroupParticipantCounts;
}) {
  const [counts, setCounts] = useState(initialCounts);
  const t = useT();
  const lang = useLang();
  const format = new Intl.NumberFormat(lang);

  useEffect(() => {
    let active = true;
    let busy = false;
    const controller = new AbortController();
    async function refresh() {
      if (!active || busy || document.visibilityState === "hidden") return;
      busy = true;
      try {
        const response = await fetch("/api/gruppen/teilnehmer", {
          cache: "no-store", signal: controller.signal,
        });
        if (!response.ok) return;
        const data = await response.json() as { counts?: GroupParticipantCounts };
        if (!data.counts || !active) return;
        const fresh = Object.fromEntries(groups.map(({ slug }) => [slug, data.counts?.[slug]]));
        if (Object.values(fresh).every(n => Number.isSafeInteger(n) && (n as number) >= 0)) {
          setCounts(fresh as GroupParticipantCounts);
        }
      } catch {
        // Keep the last verified counts until the connection is back.
      } finally {
        busy = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [groups]);

  return (
    <>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        {t("Gezählt werden angemeldete Personen mit mindestens einer sichtbaren Nachricht in der Gruppe. Keine Online-Zahl.")}
      </p>
      <ul className="flex flex-col gap-2">
        {groups.map(group => {
          const count = counts[group.slug] ?? 0;
          const label = t(count === 1 ? "{count} Person hat mitgeschrieben" : "{count} Personen haben mitgeschrieben").replace("{count}", format.format(count));
          return (
            <li key={group.slug}>
              <Link href={`/gruppen/${group.slug}`} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 transition hover:border-accent">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-ink">{group.name}</p>
                  <p className="truncate text-xs text-muted">{group.description}</p>
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-accent" aria-live="polite" aria-atomic="true" data-participant-count={count}>
                    <span className="mt-px shrink-0"><Users /></span>
                    <span className="min-w-0 break-words">{label}</span>
                  </p>
                </div>
                {group.locked && (
                  <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">{t("mit Abo")}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
