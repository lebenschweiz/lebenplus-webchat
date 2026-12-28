import { currentAdmin } from "@/lib/auth/admin";
import { boardData } from "@/lib/flow/board";
import { resetNode, saveNode } from "@/lib/flow/overrides";

export const runtime = "nodejs";

const FORBIDDEN = { error: "Nur für Moderatoren." };

/** Schritt im Prozessboard speichern. Antwortet mit dem neuen Stand aller Flows. */
export async function PUT(request: Request, ctx: RouteContext<"/api/admin/flows/[flow]/[node]">) {
  const admin = await currentAdmin();
  if (!admin) return Response.json(FORBIDDEN, { status: 403 });
  const { flow, node } = await ctx.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Kein gültiges JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || (body as { id?: unknown }).id !== node) {
    return Response.json({ error: "Schritt passt nicht zur Adresse." }, { status: 400 });
  }

  const error = saveNode(flow, body, admin.email);
  if (error) return Response.json({ error }, { status: 400 });
  return Response.json(boardData());
}

/** Änderung verwerfen: es gilt wieder der Stand aus dem Code. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/flows/[flow]/[node]">) {
  const admin = await currentAdmin();
  if (!admin) return Response.json(FORBIDDEN, { status: 403 });
  const { flow, node } = await ctx.params;
  resetNode(flow, node);
  return Response.json(boardData());
}
