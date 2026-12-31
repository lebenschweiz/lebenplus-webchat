import { currentUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";
import { langFromCookieHeader } from "@/lib/i18n/lang";
import { addToolChrome, readToolFile, toolNeedsPremium, TOOLS } from "@/lib/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liefert die geschützten Tools aus (frühere Telegram-Mini-Apps).
 *
 * Jede Datei, auch CSS, Skripte und Bilder, geht durch diese Prüfung:
 * ohne Login geht es zur Anmeldung. Premium-Tools (siehe `access` in
 * src/lib/tools.ts) brauchen zudem ein Abo, sonst geht es zur Kontoseite
 * mit der Meldung „Premium freischalten“.
 */
export async function GET(request: Request, ctx: RouteContext<"/tools/[tool]/[[...path]]">) {
  const { tool, path = [] } = await ctx.params;
  if (!TOOLS[tool]) return new Response("Dieses Tool gibt es nicht.", { status: 404 });

  // Seiten immer mit Dateinamen aufrufen: dann stimmen relative Pfade
  // (assets/…) und Sprunglinks (#…) bleiben auf der Seite.
  if (path.length === 0) return redirect(`/tools/${tool}/index.html${new URL(request.url).search}`);

  const user = await currentUser();
  // Mit Suchteil, damit z. B. ?d=… (Modul im Bewerbungstraining) nach dem Login erhalten bleibt.
  const page = `/tools/${tool}/${path.join("/")}${new URL(request.url).search}`;
  if (!user) return redirect(`/login?next=${encodeURIComponent(page)}`);
  if (toolNeedsPremium(tool) && !(await isPremium(user))) return redirect(`/konto?tool=${encodeURIComponent(tool)}`);

  const file = await readToolFile(tool, path);
  if (!file) return new Response("Nicht gefunden.", { status: 404 });

  const body = file.type.startsWith("text/html") ? addToolChrome(file.body.toString("utf8"), langFromCookieHeader(request.headers.get("cookie"))) : new Uint8Array(file.body);
  return new Response(body, {
    headers: {
      "Content-Type": file.type,
      // Nach dem Abmelden darf ein neuer Aufruf kein geschütztes Tool aus dem Browsercache laden.
      "Cache-Control": "private, no-store",
      // HTML hängt von der Sprache ab (Cookie lp_lang), siehe addToolChrome.
      Vary: "Cookie",
      "X-Robots-Tag": "noindex",
    },
  });
}

function redirect(location: string): Response {
  return new Response(null, { status: 307, headers: { Location: location } });
}
