import Link from "next/link";
import { redirect } from "next/navigation";
import AccountShell, { Notice, primaryButton } from "@/components/AccountShell";
import FlowBoard from "@/components/admin/FlowBoard";
import { currentUser } from "@/lib/auth/session";
import { isModerator } from "@/lib/groups";
import { boardData } from "@/lib/flow/board";

export const metadata = { title: "Prozessboard — Lebenplus" };
// Immer frisch aus der Datenbank, nie aus dem Build-Cache.
export const dynamic = "force-dynamic";

export default async function FlowBoardPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin/flows");

  if (!isModerator(user)) {
    return (
      <AccountShell title="Prozessboard">
        <Notice tone="error">Das Prozessboard ist nur für Moderatoren.</Notice>
        <Link href="/" className={primaryButton}>
          Zum Chat
        </Link>
      </AccountShell>
    );
  }

  return <FlowBoard initial={boardData()} />;
}
