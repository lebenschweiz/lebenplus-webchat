import { currentUser } from "@/lib/auth/session";
import { escapeHtml, mailEnabled, sendMail } from "@/lib/mail/send";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TEAM_INBOX = process.env.BEWILLIGUNGSBERATUNG_TO?.trim() || process.env.UNTERLAGEN_TO?.trim() || "lebenschweizconsulting@gmail.com";
const MAX_BODY_BYTES = 32 * 1024;
const LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

/** Beratungsanfragen aus dem für angemeldete Mitglieder freien Tool. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return fail(401, "Bitte melden Sie sich erneut an.");
  if (!mailEnabled()) return fail(503, `Der Versand ist gerade nicht verfügbar. Bitte schreiben Sie an ${TEAM_INBOX}.`);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail(413, "Die Anfrage ist zu lang.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail(415, "Ungültiges Anfrageformat.");

  let body: Record<string, unknown>;
  try {
    // Auch Anfragen ohne Content-Length begrenzen.
    const reader = request.body?.getReader();
    if (!reader) return fail(400, "Das Formular konnte nicht gelesen werden.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return fail(413, "Die Anfrage ist zu lang.");
      }
      chunks.push(value);
    }
    const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail(400, "Ungültige Anfrage.");
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "Das Formular konnte nicht gelesen werden.");
  }

  const name = field(body, "name", 120).replace(/[\r\n]/g, " ");
  const email = field(body, "email", 200);
  const phone = field(body, "phone", 60);
  const message = field(body, "message", 3000);
  const { distance, nonReturnDays } = body;
  if (!name) return fail(400, "Bitte geben Sie Ihren Namen an.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Bitte geben Sie eine gültige E-Mail-Adresse an.");
  if (typeof distance !== "number" || !Number.isInteger(distance) || distance < 5 || distance > 250 ||
      typeof nonReturnDays !== "number" || !Number.isInteger(nonReturnDays) || nonReturnDays < 0 || nonReturnDays > 120) {
    return fail(400, "Bitte überprüfen Sie die Angaben zur Status-Analyse.");
  }
  if (!allow(user.id)) return fail(429, "Sie haben bereits mehrere Anfragen gesendet. Bitte versuchen Sie es später erneut.");

  // Gleiche Einstufung wie im bestehenden Tool; nicht aus untrusted Client-Text übernehmen.
  const analysis = nonReturnDays > 60 ? "Nichtrückkehrer Status" : distance > 100 ? "Wochenaufenthalter" : "Grenzgänger (G-Status)";
  const rows = [["Name", name], ["E-Mail", email], ["Telefon", phone || "Keine Angabe"],
    ["Analyse-Ergebnis", analysis], ["Distanz", `${distance} km`], ["Nichtrückkehrtage", String(nonReturnDays)]];

  try {
    await sendMail({
      to: [{ email: TEAM_INBOX }],
      replyTo: { email, name: name.slice(0, 70) },
      subject: `Analyse-Anfrage von ${name}`,
      text: ["Neue Bewilligungsberatung aus der Lebenplus-App.", "", ...rows.map(([k, v]) => `${k}: ${v}`), "", "Nachricht:", message || "Keine Nachricht hinterlassen.", "", "Antworten geht direkt an die Person (Reply-To)."].join("\n"),
      html: `<p>Neue <strong>Bewilligungsberatung</strong> aus der Lebenplus-App.</p>
<table cellpadding="4" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#667085">${k}</td><td>${escapeHtml(v)}</td></tr>`).join("")}</table>
<p>Nachricht:</p><p style="white-space:pre-wrap">${escapeHtml(message || "Keine Nachricht hinterlassen.")}</p>
<p style="color:#667085;font-size:13px">Antworten geht direkt an die Person.</p>`,
    });
  } catch {
    // Keine Anbieter-Antwort oder personenbezogenen Daten an Besucher/Logs ausgeben.
    console.error("Bewilligungsberatung: Mailversand fehlgeschlagen.");
    return fail(502, `Das Senden hat leider nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie an ${TEAM_INBOX}.`);
  }
  return Response.json({ ok: true });
}

function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

function field(body: Record<string, unknown>, key: string, max: number): string {
  const value = body[key];
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function allow(key: string): boolean {
  const now = Date.now();
  if (recent.size > 5000) {
    for (const [id, times] of recent) if (times.every((t) => now - t >= WINDOW_MS)) recent.delete(id);
    if (recent.size > 5000 && !recent.has(key)) return false;
  }
  const times = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= LIMIT) return false;
  times.push(now);
  recent.set(key, times);
  return true;
}
