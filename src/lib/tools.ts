import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Wer ein Tool nutzen darf:
 * - "free": alle angemeldeten Mitglieder (Login genügt)
 * - "premium": nur Mitglieder mit Abo; ohne Abo kommt „Premium freischalten“
 */
export type ToolAccess = "free" | "premium";

/**
 * Geschützte Tools: die früheren Telegram-Mini-Apps von @gehalt_bot als
 * statische Webseiten unter tools/<name>/. Ausgeliefert werden sie nur über
 * /tools/<name>/…, immer nur an angemeldete Mitglieder. Mit `access` legt
 * man je Tool fest, ob es gratis ist oder das Abo braucht.
 *
 * Stand: alle "premium" wie bisher, bis Johannes die Aufteilung festlegt.
 */
export const TOOLS: Record<string, { title: string; access: ToolAccess }> = {
  einwanderungscheckliste: { title: "Einwanderungs-Checkliste", access: "premium" },
  bewerbungstraining: { title: "Bewerbungstraining", access: "premium" },
  "autoguideswiss": { title: "SwissDrive Guide", access: "premium" },
  "bewerbungsenden": { title: "LebenPlus | Dossier Upload Express", access: "premium" },
  "bewilligungsberatung": { title: "LebenPlus Consulting - Umzug & Steuern Schweiz", access: "premium" },
  "bruttonettorechner": { title: "Brutto-Netto Rechner Schweiz 2026 | Premium", access: "premium" },
  "budget-rechner": { title: "LebenPlus: Interaktiver Budget-Simulator", access: "premium" },
  "drei-saeulen-prinzip": { title: "VorsorgeCH – Steuerersparnis 2026", access: "premium" },
  "gehaltsrechner": { title: "Medianlohn-Rechner Schweiz", access: "premium" },
  "immobilieninvestmentguide": { title: "Strategischer Immobilien-Guide Schweiz 2026", access: "premium" },
  "immobilienkaufpreismonitor": { title: "Immobilien-Monitor Schweiz 2025 | Premium Dashboard", access: "premium" },
  "job-ampel-schweiz": { title: "Job-Ampel Schweiz", access: "premium" },
  "jobmarktanalyse": { title: "Arbeitsmarkt Schweiz – aktuelle Lage", access: "premium" },
  "jobportaleswiss": { title: "Job-Kompass Schweiz", access: "premium" },
  "kitakostenrechner": { title: "Kita Kostenrechner Schweiz", access: "premium" },
  "lagerraumguide": { title: "Lagerraum Guide - Dein Experten-Begleiter", access: "premium" },
  "mietpreisrechner": { title: "Mietpreis-Monitor Schweiz | Modern Edition", access: "premium" },
  "recruiteranfrage": { title: "LebenPlus | Recruiter Match Express", access: "premium" },
  "selbststaendigkeitsguide": { title: "LebenPlus StartUp Guide 2026", access: "premium" },
  "umzugsratgeber": { title: "LebenPlus Umzugs-Ratgeber & Logistik", access: "premium" },
  "versicherungsguide": { title: "leben+ versicherungsguide", access: "premium" },
  "wohnortwahlanalyse": { title: "SwissLife Compass | Ihr Wegweiser", access: "premium" },
  "wohnungsfinder": { title: "LebenPlus Wohnungsfinder - Ihr Weg zum neuen Zuhause", access: "premium" },
};

/** Liegt neben server.js im Container bzw. im Projektordner lokal. */
const ROOT = path.join(process.cwd(), "tools");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

/** Liest eine Datei eines Tools; null, wenn es sie nicht gibt oder der Pfad aus dem Ordner führt. */
export async function readToolFile(tool: string, parts: string[]): Promise<{ body: Buffer; type: string } | null> {
  if (!TOOLS[tool]) return null;
  const base = path.join(ROOT, tool);
  const file = path.resolve(base, ...parts);
  if (!file.startsWith(base + path.sep)) return null;
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return null;
  try {
    return { body: await readFile(file), type };
  } catch {
    return null;
  }
}

/**
 * Bindet das Lebenplus-Design in eine Tool-Seite ein (public/lp/tool-theme.js):
 * Farben nach der in der App gewählten Darstellung (Community/Klassisch,
 * Hell/Dunkel) und unten links die Leiste mit „Zurück zum Chat“.
 * Das Skript steht ganz oben im <head>, damit nichts in falschen Farben aufblitzt.
 */
export function addToolChrome(html: string): string {
  const tag = `<script src="/lp/tool-theme.js"></script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}${tag}`);
  return tag + html;
}

/** Gratis-Tools brauchen nur das Login, alle anderen das Abo. */
export function toolNeedsPremium(tool: string): boolean {
  return TOOLS[tool]?.access !== "free";
}
