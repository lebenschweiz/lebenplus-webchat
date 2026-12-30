import { recordCv, trackingStarted } from "@/lib/analytics/store";
import { escapeHtml, mailEnabled, sendMail, type MailAttachment } from "@/lib/mail/send";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Bewerbungs-Anfragen von lebenplus-jobs.ch (Repo lebenplus-frontend1).
 *
 * Die Job-Seiten sind statisch (GitHub Pages) und schickten früher über
 * EmailJS mit verbundenem Gmail-Konto. Dessen Google-Freigabe läuft immer
 * wieder ab („Invalid grant“), dann kam keine Bewerbung mehr an. Jetzt geht
 * das Formular hierher und wird wie „Unterlagen prüfen“ über Brevo verschickt.
 *
 * Öffentlich (kein Login), deshalb: nur von den Job-Seiten (CORS), Honeypot,
 * Limit pro IP, keine Bestätigungsmail an die eingetippte Adresse (sonst
 * liesse sich das Formular zum Verschicken von Mails an Fremde missbrauchen).
 * Dateien werden nur im Arbeitsspeicher gelesen und als Anhang weitergeschickt.
 */

const TEAM_INBOX = process.env.JOBS_BEWERBUNG_TO?.trim() || process.env.UNTERLAGEN_TO?.trim() || "lebenschweizconsulting@gmail.com";

const ORIGINS = new Set([
  "https://lebenplus-jobs.ch",
  "https://www.lebenplus-jobs.ch",
  "https://lebenschweiz.github.io",
  ...(process.env.JOBS_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? []),
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_BODY_BYTES = MAX_FILE_BYTES + 256 * 1024;

const FORMATS: Record<string, (head: Uint8Array) => boolean> = {
  pdf: (h) => startsWith(h, [0x25, 0x50, 0x44, 0x46]), // %PDF
  docx: (h) => startsWith(h, [0x50, 0x4b, 0x03, 0x04]), // ZIP
  doc: (h) => startsWith(h, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), // OLE
};

/** Höchstens 8 Anfragen pro IP und Stunde. */
const LIMIT = 8;
const WINDOW_MS = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

function cors(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: cors(request) });
}

export async function POST(request: Request) {
  try { trackingStarted(); } catch { console.warn("Analytics: tracking start unavailable"); }
  const headers = cors(request);
  const fail = (status: number, error: string) => Response.json({ error }, { status, headers });

  const origin = request.headers.get("origin");
  if (origin && !ORIGINS.has(origin)) return fail(403, "Nicht erlaubt.");
  if (!mailEnabled()) return fail(503, `Der Versand ist gerade nicht eingerichtet. Bitte schick deine Anfrage per Mail an ${TEAM_INBOX}.`);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return fail(413, "Die Datei ist zu gross (max. 5 MB).");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "Das Formular konnte nicht gelesen werden.");
  }

  // Honeypot: unsichtbares Feld, das nur Bots ausfüllen. Still „erfolgreich“ antworten.
  if (text(form, "website", 200)) return Response.json({ ok: true }, { headers });

  const name = text(form, "name", 120);
  const email = text(form, "email", 200);
  const phone = text(form, "phone", 60);
  const message = text(form, "message", 3000);
  const stelle = text(form, "stelle", 300);
  const firma = text(form, "unternehmen", 200);
  const ort = text(form, "ort", 200);
  const kategorie = text(form, "kategorie", 60);
  const link = text(form, "link", 1000);
  if (!name) return fail(400, "Bitte gib deinen Namen an.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Bitte gib eine gültige E-Mail-Adresse an.");
  if (form.get("consent") !== "on") return fail(400, "Bitte stimme der Weitergabe deiner Angaben zu.");

  const attachments: MailAttachment[] = [];
  const file = form.get("lebenslauf");
  if (file instanceof File && file.size > 0) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!FORMATS[ext]) return fail(400, "Lebenslauf bitte als PDF oder Word (DOC/DOCX).");
    if (file.size > MAX_FILE_BYTES) return fail(413, "Der Lebenslauf ist grösser als 5 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!FORMATS[ext](bytes.subarray(0, 8))) return fail(400, `Die Datei ist keine gültige ${ext.toUpperCase()}-Datei.`);
    attachments.push({ name: safeName(file.name, ext), content: Buffer.from(bytes).toString("base64") });
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unbekannt";
  if (!allow(ip)) return fail(429, "Du hast in der letzten Stunde schon mehrere Anfragen gesendet. Bitte versuch es später nochmal.");

  const safeLink = /^https?:\/\//i.test(link) ? link : "";
  const rows: [string, string][] = [
    ["Stelle", stelle || "–"],
    ["Unternehmen", firma || "–"],
    ["Ort", ort || "–"],
    ["Bereich", kategorie || "–"],
    ["Name", name],
    ["E-Mail", email],
    ["Telefon", phone || "–"],
    ["Lebenslauf", attachments[0]?.name ?? "keiner angehängt"],
  ];

  try {
    await sendMail({
      to: [{ email: TEAM_INBOX }],
      replyTo: { email, name: name.slice(0, 70) },
      subject: `Job-Anfrage: ${stelle || "Stelle"} – ${name}`.slice(0, 200),
      text: [
        "Neue Bewerbungs-Anfrage über lebenplus-jobs.ch.",
        "",
        ...rows.map(([k, v]) => `${k}: ${v}`),
        `Original-Inserat: ${safeLink || "–"}`,
        "",
        "Nachricht:",
        message || "–",
        "",
        "„Antworten“ geht direkt an die Person (Reply-To).",
      ].join("\n"),
      html: `<p>Neue Bewerbungs-Anfrage über <strong>lebenplus-jobs.ch</strong>.</p>
<table cellpadding="4" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#667085">${k}</td><td>${escapeHtml(v)}</td></tr>`)
        .join("")}<tr><td style="color:#667085">Original-Inserat</td><td>${
        safeLink ? `<a href="${escapeHtml(safeLink)}">öffnen</a>` : "–"
      }</td></tr></table>
<p style="color:#667085;margin-bottom:4px">Nachricht:</p>
<p style="white-space:pre-wrap;margin-top:0">${escapeHtml(message || "–")}</p>
<p style="color:#667085;font-size:13px">„Antworten“ geht direkt an die Person.</p>`,
      attachments,
    });
  } catch (error) {
    console.error("Job-Anfrage fehlgeschlagen:", error);
    return fail(502, `Das Senden hat leider nicht geklappt. Bitte versuch es nochmal oder schreib an ${TEAM_INBOX}.`);
  }

  if (attachments.length) recordCv("jobs");
  return Response.json({ ok: true }, { headers });
}

function text(form: FormData, key: string, max: number): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  return sig.every((b, i) => bytes[i] === b);
}

function safeName(name: string, ext: string): string {
  const base = name.replace(/^.*[\\/]/, "").replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} ._()-]/gu, "_").trim().slice(0, 80);
  return `${base || "Lebenslauf"}.${ext}`;
}

function allow(key: string): boolean {
  const now = Date.now();
  if (recent.size > 5000) recent.clear();
  const times = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= LIMIT) {
    recent.set(key, times);
    return false;
  }
  times.push(now);
  recent.set(key, times);
  return true;
}
