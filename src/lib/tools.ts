import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Geschützte Tools: die früheren Telegram-Mini-Apps von @gehalt_bot als
 * statische Webseiten unter tools/<name>/. Ausgeliefert werden sie nur über
 * /tools/<name>/…, und nur an angemeldete Mitglieder mit Abo.
 */
export const TOOLS: Record<string, { title: string }> = {
  einwanderungscheckliste: { title: "Einwanderungs-Checkliste" },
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

/** Kleiner Knopf zurück zum Chat, damit man in der App nicht in einem Tool festsitzt. */
export function addBackButton(html: string): string {
  const back =
    `<a href="/" style="position:fixed;left:12px;bottom:12px;z-index:2147483647;padding:8px 14px;` +
    `border-radius:999px;background:#1d4ed8;color:#fff;font:600 14px/1.2 system-ui,sans-serif;` +
    `text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25)">← Zurück zum Chat</a>`;
  return html.replace(/<\/body>/i, `${back}</body>`);
}
