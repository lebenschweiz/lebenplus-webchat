import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Lang } from "./i18n/lang";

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
 * Aufteilung von Johannes am 29.12.2026 festgelegt: Bewerbung, Recruiter,
 * Selbständigkeit, Immobilien und Wohnortwahl Premium, alles andere gratis.
 */
export const TOOLS: Record<string, { title: string; access: ToolAccess }> = {
  einwanderungscheckliste: { title: "Einwanderungs-Checkliste", access: "free" },
  bewerbungstraining: { title: "Bewerbungstraining", access: "premium" },
  "autoguideswiss": { title: "SwissDrive Guide", access: "free" },
  "bewerbungsenden": { title: "Unterlagen prüfen lassen", access: "premium" },
  "bewilligungsberatung": { title: "LebenPlus Consulting - Umzug & Steuern Schweiz", access: "free" },
  "bruttonettorechner": { title: "Brutto-Netto Rechner Schweiz 2026 | Premium", access: "free" },
  "budget-rechner": { title: "LebenPlus: Interaktiver Budget-Simulator", access: "free" },
  "drei-saeulen-prinzip": { title: "VorsorgeCH – Steuerersparnis 2026", access: "free" },
  "gehaltsrechner": { title: "Medianlohn-Rechner Schweiz", access: "free" },
  "immobilieninvestmentguide": { title: "Strategischer Immobilien-Guide Schweiz 2026", access: "premium" },
  "immobilienkaufpreismonitor": { title: "Immobilien-Monitor Schweiz 2025 | Premium Dashboard", access: "premium" },
  "job-ampel-schweiz": { title: "Job-Ampel Schweiz", access: "free" },
  "jobmarktanalyse": { title: "Arbeitsmarkt Schweiz – aktuelle Lage", access: "free" },
  "jobportaleswiss": { title: "Job-Kompass Schweiz", access: "free" },
  "kitakostenrechner": { title: "Kita Kostenrechner Schweiz", access: "free" },
  "lagerraumguide": { title: "Lagerraum Guide - Dein Experten-Begleiter", access: "free" },
  "mietpreisrechner": { title: "Mietpreis-Monitor Schweiz | Modern Edition", access: "free" },
  "recruiteranfrage": { title: "LebenPlus | Recruiter Match Express", access: "premium" },
  "selbststaendigkeitsguide": { title: "LebenPlus StartUp Guide 2026", access: "premium" },
  "umzugsratgeber": { title: "LebenPlus Umzugs-Ratgeber & Logistik", access: "free" },
  "versicherungsguide": { title: "leben+ versicherungsguide", access: "free" },
  "wohnortwahlanalyse": { title: "SwissLife Compass | Ihr Wegweiser", access: "premium" },
  "wohnungsfinder": { title: "LebenPlus Wohnungsfinder - Ihr Weg zum neuen Zuhause", access: "free" },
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
export function addToolChrome(html: string, lang: Lang = "de"): string {
  let tag = `<script src="/lp/tool-theme.js"></script>`;
  // Auf Englisch/Russisch übersetzt Google Translate die (deutschen) Tool-Seiten im Browser, siehe public/lp/tool-translate.js.
  if (lang !== "de") tag += `<script src="/lp/tool-translate.js" data-lang="${lang}"></script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}${tag}`);
  return tag + html;
}

/** Gratis-Tools brauchen nur das Login, alle anderen das Abo. */
export function toolNeedsPremium(tool: string): boolean {
  return TOOLS[tool]?.access !== "free";
}
