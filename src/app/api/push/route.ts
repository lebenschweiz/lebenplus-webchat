import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/session";
import { isPushPlatform, isPushToken, registerDevice, unregisterDevice } from "@/lib/push";

export const runtime = "nodejs";

/** Die App meldet ihr Geraete-Token fuer Push-Nachrichten (nur angemeldet). */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "login" }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { token?: unknown; platform?: unknown };
  if (!isPushToken(body.token) || !isPushPlatform(body.platform)) {
    return NextResponse.json({ error: "ungueltig" }, { status: 400 });
  }
  registerDevice(user.id, body.token, body.platform);
  return NextResponse.json({ ok: true });
}

/** Nach dem Abmelden: dieses Geraet bekommt keine Nachrichten mehr. */
export async function DELETE(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { token?: unknown };
  if (isPushToken(body.token)) unregisterDevice(body.token);
  return NextResponse.json({ ok: true });
}
