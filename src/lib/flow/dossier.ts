/** Shared, same-origin destination for the protected dossier upload tool. */
export const DOSSIER_UPLOAD_URL = "/tools/bewerbungsenden/index.html";
export const DOSSIER_UPLOAD_LABEL = "Unterlagen hochladen & senden";
export const DOSSIER_UPLOAD_TEXT =
  "Wenn du deine Bewerbungsunterlagen fertig vorbereitet hast, kannst du sie vom LebenPlus-Team prüfen lassen.\n\n" +
  "📎 Tippe auf „Unterlagen hochladen & senden“, wähle deinen Lebenslauf und weitere Unterlagen aus (PDF, DOC oder DOCX) und bestätige den Versand direkt in der App. Du musst keine eigene E-Mail schreiben.\n\n" +
  "Wir prüfen deine Unterlagen unter Berücksichtigung der DSGVO und löschen sie nach der Prüfung. Du erhältst dein Feedback per E-Mail.";

/** Includes links stored by older versions of the chat. */
export function isDossierUploadUrl(url?: string): boolean {
  return url === DOSSIER_UPLOAD_URL || url === "/tools/bewerbungsenden" || url === "/tools/bewerbungsenden/" ||
    /^(?:https?:\/\/)?t\.me\/gehalt_bot\/bewerbungsenden\/?$/i.test(url ?? "");
}

const LEGACY_COPY =
  "Wenn du deine Unterlagen fertig gestellt hast und die Bewerbungsleitfäden und optional das Bewerbungstraining durchlaufen bist, ergibt es Sinn deine Unterlagen prüfen zu lassen. " +
  "\n\nDas Lebenplus-Team übernimmt diese Arbeit für dich und achtet dabei auf aktuelle DSGVO-Richtlinien. Wenn du dich dafür entscheidest deinen Lebenslauf an uns zu senden, wird dieser nach Prüfung durch uns unwiderruflich bei uns gelöscht.";
const LEGACY_TEXTS = [
  LEGACY_COPY,
  `${LEGACY_COPY} \n\nFalls du Fragen hast, wende dich dazu an "lebenschweizconsulting@gmail.com"`,
  `${LEGACY_COPY} \n\nÜber „Lebenslauf senden“ lädst du deine Unterlagen direkt hier hoch, sie gehen per Mail an unser Team. Falls du Fragen hast, schreib an lebenschweizconsulting@gmail.com.`,
];
function normalize(text: string): string {
  return text.replace(/[ \t]+\n/g, "\n").trim();
}

/** Match only the known previous stock messages, never an arbitrary chat or admin edit. */
export function isLegacyDossierText(text: string): boolean {
  return LEGACY_TEXTS.some((legacy) => normalize(legacy) === normalize(text));
}
