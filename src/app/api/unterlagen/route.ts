import { recordCv, trackingStarted } from "@/lib/analytics/store";
import { currentUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/billing";
import { toolNeedsPremium } from "@/lib/tools";
import { escapeHtml, mailEnabled, sendMail, type MailAttachment } from "@/lib/mail/send";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * „Unterlagen prüfen lassen“: Lebenslauf/Dossier direkt aus der App an das
 * Lebenplus-Team schicken (Formular unter /tools/bewerbungsenden).
 *
 * Datenschutz: Die Dateien werden nur im Arbeitsspeicher gelesen und als
 * Anhang weitergeschickt — nichts landet auf der Platte oder in der Datenbank.
 */

/** Empfänger; ohne Angabe das Team-Postfach aus dem Chat-Text. */
const TEAM_INBOX = process.env.UNTERLAGEN_TO?.trim() || "lebenschweizconsulting@gmail.com";

const MAX_FILES = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024;
/** Etwas Luft für Formularfelder und Multipart-Rahmen. */
const MAX_BODY_BYTES = MAX_TOTAL_BYTES + 256 * 1024;

/** Erlaubte Formate, geprüft an Endung und Dateianfang (nicht am Browser-MIME-Typ). */
const FORMATS: Record<string, (head: Uint8Array) => boolean> = {
  pdf: (h) => startsWith(h, [0x25, 0x50, 0x44, 0x46]), // %PDF
  docx: (h) => startsWith(h, [0x50, 0x4b, 0x03, 0x04]), // ZIP
  doc: (h) => startsWith(h, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), // OLE
};

/** Höchstens 5 Sendungen pro Konto und Stunde (gegen versehentliches Mehrfachsenden und Missbrauch). */
const LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  return Response.json({ email: user.email, name: user.name ?? "", enabled: mailEnabled(), inbox: TEAM_INBOX });
}

export async function POST(request: Request) {
  try { trackingStarted(); } catch { console.warn("Analytics: tracking start unavailable"); }
  const user = await currentUser();
  if (!user) return fail(401, "Bitte melde dich zuerst an.");
  // Gleiche Regel wie das Tool „Unterlagen prüfen lassen“ (access in src/lib/tools.ts).
  if (toolNeedsPremium("bewerbungsenden") && !(await isPremium(user))) return fail(403, "Dieser Service ist für Lebenplus-Mitglieder mit Abo.");
  if (!mailEnabled()) {
    return fail(503, `Der Versand ist gerade nicht eingerichtet. Schick deine Unterlagen bitte per Mail an ${TEAM_INBOX}.`);
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return fail(413, "Die Dateien sind zusammen zu gross (max. 10 MB).");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "Das Formular konnte nicht gelesen werden.");
  }

  const name = text(form, "name", 120);
  const email = text(form, "email", 200);
  const phone = text(form, "phone", 60);
  const role = text(form, "role", 200);
  const message = text(form, "message", 3000);
  if (!name) return fail(400, "Bitte gib deinen Namen an.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Bitte gib eine gültige E-Mail-Adresse an.");
  if (form.get("consent") !== "on") return fail(400, "Bitte stimme der Verarbeitung deiner Unterlagen zu.");

  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return fail(400, "Bitte wähle mindestens eine Datei aus.");
  if (files.length > MAX_FILES) return fail(400, `Höchstens ${MAX_FILES} Dateien auf einmal.`);

  const attachments: MailAttachment[] = [];
  let total = 0;
  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!FORMATS[ext]) return fail(400, `„${file.name}“: bitte nur PDF oder Word (DOC/DOCX).`);
    if (file.size > MAX_FILE_BYTES) return fail(413, `„${file.name}“ ist grösser als 5 MB.`);
    total += file.size;
    if (total > MAX_TOTAL_BYTES) return fail(413, "Die Dateien sind zusammen zu gross (max. 10 MB).");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!FORMATS[ext](bytes.subarray(0, 8))) return fail(400, `„${file.name}“ ist keine gültige ${ext.toUpperCase()}-Datei.`);
    attachments.push({ name: safeName(file.name, ext), content: Buffer.from(bytes).toString("base64") });
  }

  if (!allow(user.id)) return fail(429, "Du hast in der letzten Stunde schon mehrmals Unterlagen gesendet. Bitte versuch es später nochmal.");

  const rows: [string, string][] = [
    ["Name", name],
    ["E-Mail", email],
    ["Telefon", phone || "–"],
    ["Wunschstelle / Branche", role || "–"],
    ["Lebenplus-Konto", user.email],
  ];
  const fileList = attachments.map((a) => a.name).join(", ");

  try {
    await sendMail({
      to: [{ email: TEAM_INBOX }],
      replyTo: { email, name: name.slice(0, 70) },
      subject: `Unterlagen-Check: ${name}`,
      text: [
        "Neue Anfrage „Unterlagen prüfen“ aus der Lebenplus-App.",
        "",
        ...rows.map(([k, v]) => `${k}: ${v}`),
        `Dateien: ${fileList}`,
        "",
        "Nachricht:",
        message || "–",
        "",
        "Antworten geht direkt an die Person (Reply-To).",
        "Die Person wurde informiert, dass die Unterlagen nach der Prüfung gelöscht werden.",
      ].join("\n"),
      html: `<p>Neue Anfrage <strong>„Unterlagen prüfen“</strong> aus der Lebenplus-App.</p>
<table cellpadding="4" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#667085">${k}</td><td>${escapeHtml(v)}</td></tr>`)
        .join("")}<tr><td style="color:#667085">Dateien</td><td>${escapeHtml(fileList)}</td></tr></table>
<p style="color:#667085;margin-bottom:4px">Nachricht:</p>
<p style="white-space:pre-wrap;margin-top:0">${escapeHtml(message || "–")}</p>
<p style="color:#667085;font-size:13px">„Antworten“ geht direkt an die Person. Sie wurde informiert, dass die Unterlagen nach der Prüfung gelöscht werden.</p>`,
      attachments,
    });
  } catch (error) {
    console.error("Unterlagen-Versand fehlgeschlagen:", error);
    return fail(502, `Der Versand hat leider nicht geklappt. Bitte versuch es nochmal oder schick die Unterlagen an ${TEAM_INBOX}.`);
  }

  recordCv("app");

  // Bestätigung ans Konto (ohne Anhang, nie an eine frei eingetippte Adresse).
  // Scheitert sie, ist die Sendung trotzdem angekommen.
  sendMail({
    to: [{ email: user.email }],
    replyTo: { email: TEAM_INBOX },
    subject: "Wir haben deine Unterlagen erhalten",
    text: [
      `Hallo ${name},`,
      "",
      `danke für deine Unterlagen (${fileList}). Das Lebenplus-Team prüft sie und meldet sich bei dir.`,
      "Nach der Prüfung werden deine Unterlagen bei uns gelöscht.",
      "",
      `Fragen? Antworte einfach auf diese Mail oder schreib an ${TEAM_INBOX}.`,
      "",
      "Dein Lebenplus-Team",
    ].join("\n"),
  }).catch((error) => console.error("Bestätigungsmail fehlgeschlagen:", error));

  return Response.json({ ok: true, files: attachments.map((a) => a.name) });
}

function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

function text(form: FormData, key: string, max: number): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  return sig.every((b, i) => bytes[i] === b);
}

/** Dateiname ohne Pfad und Steuerzeichen, mit der geprüften Endung. */
function safeName(name: string, ext: string): string {
  const base = name.replace(/^.*[\\/]/, "").replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} ._()-]/gu, "_").trim().slice(0, 80);
  return `${base || "Unterlagen"}.${ext}`;
}

function allow(userId: string): boolean {
  const now = Date.now();
  const times = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= LIMIT) {
    recent.set(userId, times);
    return false;
  }
  times.push(now);
  recent.set(userId, times);
  return true;
}
