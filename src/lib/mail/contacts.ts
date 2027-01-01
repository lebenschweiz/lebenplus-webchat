/**
 * Neue App-Anmeldungen als Kontakt in Brevo, Liste «App-Nutzer».
 *
 * Dort sieht Johannes unter Kontakte, wer sich neu angemeldet hat, und kann
 * die Liste später anschreiben. Bewusst NICHT Liste #3 «Lebenplus Leads»:
 * an der hängen Mail-Automationen.
 *
 * Regeln aus dem Brevo-Setup:
 * - Vorname in VORNAME (Nachname in NACHNAME), Herkunft SOURCE=app.
 * - Kein SMS-Attribut setzen: Brevo verwirft Kontakte mit doppelter
 *   SMS-Nummer stillschweigend. (Die App kennt ohnehin keine Telefonnummer.)
 * - Bestehende Kontakte nicht doppelt anlegen und ihre Werte nicht
 *   überschreiben: nur leere Felder füllen und zur Liste hinzufügen.
 *
 * Läuft mit demselben BREVO_API_KEY wie der Mailversand. Die Liste wird beim
 * ersten Mal anhand des Namens gesucht und, falls nötig, angelegt; mit
 * BREVO_APP_LIST_ID lässt sich eine feste Listen-ID vorgeben.
 * Fehler werden nur geloggt, die Anmeldung selbst hängt nie davon ab.
 */

export const APP_LIST_NAME = "App-Nutzer";
const LEADS_LIST_ID = 3;

class BrevoError extends Error {
  status: number;
  code: string | null;
  constructor(status: number, code: string | null, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function brevo<T>(method: string, path: string, body?: unknown): Promise<T> {
  const key = process.env.BREVO_API_KEY?.trim();
  if (!key) throw new Error("BREVO_API_KEY fehlt.");
  const res = await fetch(`https://api.brevo.com/v3/${path}`, {
    method,
    headers: { "api-key": key, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text();
  if (!res.ok) {
    let code: string | null = null;
    try {
      code = (JSON.parse(text) as { code?: string }).code ?? null;
    } catch {}
    throw new BrevoError(res.status, code, `Brevo ${method} ${path.startsWith("contacts/lists") ? "contacts/lists" : "contacts"}: HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

/** "Max Muster" → VORNAME Max, NACHNAME Muster. */
export function nameAttributes(name: string | null | undefined): { VORNAME?: string; NACHNAME?: string } {
  const parts = (name ?? "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (!parts.length) return {};
  const [first, ...rest] = parts;
  return rest.length ? { VORNAME: first, NACHNAME: rest.join(" ") } : { VORNAME: first };
}

/** Nur die Felder, die beim bestehenden Kontakt noch leer sind. */
export function missingAttributes(
  existing: Record<string, unknown> | undefined,
  wanted: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(wanted)) {
    const current = existing?.[k];
    if (current == null || (typeof current === "string" && !current.trim())) out[k] = v;
  }
  return out;
}

type List = { id: number; name: string; folderId?: number };
let listId: Promise<number> | null = null;

async function findOrCreateList(): Promise<number> {
  const fixed = Number(process.env.BREVO_APP_LIST_ID?.trim());
  if (Number.isSafeInteger(fixed) && fixed > 0) {
    if (fixed === LEADS_LIST_ID) throw new Error("BREVO_APP_LIST_ID darf nicht die Leads-Liste #3 sein.");
    return fixed;
  }
  const all: List[] = [];
  for (let offset = 0; offset < 1000; offset += 50) {
    const page = await brevo<{ lists?: List[]; count?: number }>("GET", `contacts/lists?limit=50&offset=${offset}`);
    const lists = page.lists ?? [];
    all.push(...lists);
    if (lists.length < 50) break;
  }
  const found = all.find((l) => l.name.trim().toLowerCase() === APP_LIST_NAME.toLowerCase());
  if (found) return found.id;
  // Neue Liste im selben Ordner wie die übrigen Lebenplus-Listen.
  const folderId = all.find((l) => l.id === LEADS_LIST_ID)?.folderId ?? all[0]?.folderId ?? 1;
  const created = await brevo<{ id: number }>("POST", "contacts/lists", { name: APP_LIST_NAME, folderId });
  console.log(`[brevo] Liste «${APP_LIST_NAME}» angelegt (#${created.id}).`);
  return created.id;
}

function appListId(): Promise<number> {
  if (!listId) {
    listId = findOrCreateList();
    listId.catch(() => (listId = null)); // beim nächsten Mal neu versuchen
  }
  return listId;
}

/** Trägt eine neue App-Anmeldung in Brevo ein. Wirft nie. */
export async function addAppSignup(email: string, name?: string | null): Promise<void> {
  if (!process.env.BREVO_API_KEY?.trim()) return;
  try {
    const list = await appListId();
    const attributes: Record<string, string> = { ...nameAttributes(name), SOURCE: "app" };
    try {
      // Ohne updateEnabled: bestehende Kontakte werden so nie überschrieben.
      await brevo("POST", "contacts", { email, attributes, listIds: [list] });
      return;
    } catch (err) {
      if (!(err instanceof BrevoError && err.status === 400 && err.code === "duplicate_parameter")) throw err;
    }
    // Kontakt gibt es schon (z. B. aus dem Funnel): nur Lücken füllen, SOURCE bleibt.
    const id = encodeURIComponent(email);
    const existing = await brevo<{ attributes?: Record<string, unknown> }>("GET", `contacts/${id}`);
    const missing = missingAttributes(existing.attributes, attributes);
    await brevo("PUT", `contacts/${id}`, {
      listIds: [list],
      ...(Object.keys(missing).length ? { attributes: missing } : {}),
    });
  } catch (err) {
    console.error("[brevo] App-Anmeldung nicht übertragen:", err instanceof Error ? err.message : err);
  }
}

/** Beim Loeschen eines Kontos: aus der Liste «App-Nutzer» austragen. Wirft nie. */
export async function removeAppSignup(email: string): Promise<void> {
  if (!process.env.BREVO_API_KEY?.trim()) return;
  try {
    const list = await appListId();
    await brevo("POST", `contacts/lists/${list}/contacts/remove`, { emails: [email] });
  } catch (err) {
    // 400 "Contact already removed" o. ä. ist kein Problem.
    if (!(err instanceof BrevoError && err.status === 400)) {
      console.error("[brevo] Austragen nach Kontolöschung fehlgeschlagen:", err instanceof Error ? err.message : err);
    }
  }
}
