import { cookies } from "next/headers";
import { createLoginToken, isAppChallenge, upsertUser } from "@/lib/auth/accounts";
import { APPLE_STATE_COOKIE, appleNameFromForm, finishAppleLogin } from "@/lib/auth/apple";
import { seeOther, withQuery } from "@/lib/auth/redirect";
import { appUrl, safeNext, signIn } from "@/lib/auth/session";

export const runtime = "nodejs";

/** Apple schickt code, state und (nur beim ersten Mal) den Namen als Formular. */
export async function POST(request: Request) {
  const form = await request.formData();
  const store = await cookies();
  const raw = store.get(APPLE_STATE_COOKIE)?.value;
  store.delete({ name: APPLE_STATE_COOKIE, path: "/api/auth/apple" });

  let saved: { state?: string; nonce?: string; next?: string; appChallenge?: string } = {};
  try {
    saved = raw ? JSON.parse(raw) : {};
  } catch {
    // ungueltiges Cookie -> wie fehlend behandeln
  }
  const next = safeNext(saved.next);
  const code = form.get("code");

  // Abbruch durch die Person ("error=user_cancelled_authorize") oder fremder state.
  if (typeof code !== "string" || !saved.state || !saved.nonce || form.get("state") !== saved.state) {
    const cancelled = form.get("error") === "user_cancelled_authorize";
    return seeOther(withQuery("/login", cancelled ? { next } : { fehler: "apple", next }));
  }

  try {
    const profile = await finishAppleLogin(appUrl(request), code, saved.nonce);
    const user = upsertUser(profile.email, {
      name: appleNameFromForm(form.get("user")),
      appleSub: profile.sub,
      appleRefreshToken: profile.refreshToken,
    });
    if (isAppChallenge(saved.appChallenge)) {
      // Login lief im System-Browser: einen an die App gebundenen Token
      // zurueck in die App reichen (wie bei Google).
      const token = createLoginToken(user.email, saved.appChallenge);
      return seeOther(withQuery("/login/zur-app", { token, next }));
    }
    await signIn(user.id);
  } catch (error) {
    console.error("Apple-Login fehlgeschlagen:", error);
    return seeOther(withQuery("/login", { fehler: "apple", next }));
  }
  return seeOther(next);
}
