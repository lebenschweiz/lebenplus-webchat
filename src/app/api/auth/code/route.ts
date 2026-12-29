import { consumeLoginCode, isValidEmail, normaliseEmail, upsertUser } from "@/lib/auth/accounts";
import { seeOther, withQuery } from "@/lib/auth/redirect";
import { safeNext, signIn } from "@/lib/auth/session";

export const runtime = "nodejs";

/**
 * Formular "Code eingeben": meldet genau dort an, wo der Code eingetippt
 * wird. Wichtig fuer Home-Bildschirm-Webapp und native App, die eigene
 * Cookies haben und vom Link aus der Mail (Safari) nichts mitbekommen.
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const email = normaliseEmail(String(form.get("email") ?? ""));
  const next = safeNext(form.get("next"));
  const code = String(form.get("code") ?? "");

  const confirmed = isValidEmail(email) ? consumeLoginCode(email, code) : null;
  if (!confirmed) return seeOther(withQuery("/login", { gesendet: email, fehler: "code", next }));

  const user = upsertUser(confirmed);
  await signIn(user.id);
  return seeOther(next);
}
