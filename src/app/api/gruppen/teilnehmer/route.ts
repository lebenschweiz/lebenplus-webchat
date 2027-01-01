import { currentUser } from "@/lib/auth/session";
import { groupParticipantCounts } from "@/lib/groups";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store" };

/** Aggregates only; no user IDs, names, emails, activity timestamps or messages. */
export async function GET() {
  if (!await currentUser()) {
    return Response.json({ error: "Bitte melde dich an." }, { status: 401, headers });
  }
  return Response.json({ counts: groupParticipantCounts() }, { headers });
}
