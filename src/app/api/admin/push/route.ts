import { currentAdmin } from "@/lib/auth/admin";
import { seeOther, withQuery } from "@/lib/auth/redirect";
import { safeNext } from "@/lib/auth/session";
import { sendPush } from "@/lib/push";

export const runtime = "nodejs";

/** Mitteilung an alle App-Geraete (nur Moderatoren, Formular auf /admin/push). */
export async function POST(request: Request) {
  const admin = await currentAdmin();
  if (!admin) return seeOther(withQuery("/login", { next: "/admin/push" }));

  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  const body = String(form.get("body") ?? "").trim().slice(0, 240);
  const rawPath = String(form.get("path") ?? "").trim();
  if (!title || !body) return seeOther(withQuery("/admin/push", { fehler: "leer" }));

  // Nur an das eigene Konto: zum Ausprobieren, bevor alle die Nachricht bekommen.
  const onlyMe = form.get("test") === "1";
  const result = await sendPush({ title, body, path: rawPath ? safeNext(rawPath) : "/" }, onlyMe ? admin.id : undefined);
  return seeOther(
    withQuery("/admin/push", {
      gesendet: String(result.sent),
      fehler_anzahl: String(result.failed),
      uebersprungen: String(result.skipped),
    }),
  );
}
