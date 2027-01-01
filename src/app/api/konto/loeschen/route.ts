import { cookies } from "next/headers";
import { deleteAccount } from "@/lib/auth/delete-account";
import { seeOther, withQuery } from "@/lib/auth/redirect";
import { AUTH_COOKIE, currentUser } from "@/lib/auth/session";

export const runtime = "nodejs";

/** Konto endgueltig loeschen (Formular auf /konto/loeschen). */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return seeOther(withQuery("/login", { next: "/konto/loeschen" }));

  const form = await request.formData();
  if (form.get("bestaetigt") !== "ja") return seeOther(withQuery("/konto/loeschen", { fehler: "bestaetigen" }));

  try {
    await deleteAccount(user);
  } catch (error) {
    console.error("Konto loeschen fehlgeschlagen:", error);
    return seeOther(withQuery("/konto", { fehler: "loeschen" }));
  }
  // Die Sitzungen sind mit dem Konto geloescht, das Cookie gleich mit.
  (await cookies()).delete(AUTH_COOKIE);
  return seeOther("/konto/geloescht");
}
