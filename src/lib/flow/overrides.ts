import { db } from "../db";
import { flows as baseFlows } from "./flows";
import type { Action, Button, Flow, Node, Target } from "./types";

/**
 * Änderungen aus dem Prozessboard (/admin/flows).
 *
 * Die Flows selbst bleiben im Code (flows.generated.ts + Anpassungen in
 * flows.ts). Was im Board bearbeitet wird, liegt als ganzer Node in der
 * Datenbank und ersetzt beim Laden den Node aus dem Code. "Zurücksetzen"
 * löscht die Zeile, dann gilt wieder der Stand aus dem Code.
 *
 * So überleben Änderungen jedes Deployment (Volume /data), und ein neuer
 * ManyChat-Import überschreibt nichts, was von Hand angepasst wurde.
 */

db.exec(`
  CREATE TABLE IF NOT EXISTS flow_overrides (
    flow_id    TEXT NOT NULL,
    node_id    TEXT NOT NULL,
    data       TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    PRIMARY KEY (flow_id, node_id)
  );
`);

export interface OverrideInfo {
  flowId: string;
  nodeId: string;
  updatedAt: string;
  updatedBy: string;
}

interface Row {
  flow_id: string;
  node_id: string;
  data: string;
  updated_at: string;
  updated_by: string;
}

function rows(): Row[] {
  return db.prepare("SELECT flow_id, node_id, data, updated_at, updated_by FROM flow_overrides").all() as unknown as Row[];
}

/** Billiger Fingerabdruck: ändert sich bei jedem Speichern und Zurücksetzen. */
function stamp(): string {
  const row = db
    .prepare("SELECT COUNT(*) AS n, COALESCE(MAX(updated_at), '') AS t FROM flow_overrides")
    .get() as { n: number; t: string };
  return `${row.n}|${row.t}`;
}

function apply(rowsList: Row[]): Flow[] {
  const byKey = new Map(rowsList.map((r) => [`${r.flow_id}/${r.node_id}`, JSON.parse(r.data) as Node]));
  return baseFlows.map((flow) => ({
    ...flow,
    nodes: flow.nodes.map((node) => byKey.get(`${flow.id}/${node.id}`) ?? node),
  }));
}

// Cache am globalThis: Chat-Route und Admin-API können in getrennten Bundles
// liegen, teilen sich aber den Prozess.
const cache = globalThis as unknown as { __flowCache?: { stamp: string; flows: Flow[] } };

/** Flows, wie sie der Chat gerade ausspielt: Code-Stand plus Änderungen aus dem Board. */
export function currentFlows(): Flow[] {
  const current = stamp();
  if (cache.__flowCache?.stamp !== current) {
    cache.__flowCache = { stamp: current, flows: apply(rows()) };
  }
  return cache.__flowCache.flows;
}

/** Stand aus dem Code, ohne Änderungen aus dem Board. */
export function originalFlows(): Flow[] {
  return baseFlows;
}

export function listOverrides(): OverrideInfo[] {
  return rows().map((r) => ({ flowId: r.flow_id, nodeId: r.node_id, updatedAt: r.updated_at, updatedBy: r.updated_by }));
}

export function resetNode(flowId: string, nodeId: string): void {
  db.prepare("DELETE FROM flow_overrides WHERE flow_id = ? AND node_id = ?").run(flowId, nodeId);
}

/**
 * Prüft die Änderung und speichert sie. Gibt eine Fehlermeldung zurück,
 * wenn etwas nicht passt — dann wird nichts gespeichert.
 */
export function saveNode(flowId: string, input: unknown, user: string): string | null {
  const flow = baseFlows.find((f) => f.id === flowId);
  if (!flow) return "Diesen Flow gibt es nicht.";
  if (!input || typeof input !== "object") return "Ungültige Daten.";
  const raw = input as Record<string, unknown>;
  const original = flow.nodes.find((n) => n.id === raw.id);
  if (!original) return "Diesen Schritt gibt es nicht.";
  if (raw.type !== original.type) return "Der Typ eines Schritts kann nicht geändert werden.";

  let node: Node;
  try {
    node = clean(original, raw, flowId);
  } catch (error) {
    return error instanceof Error ? error.message : "Ungültige Daten.";
  }

  db.prepare(
    `INSERT INTO flow_overrides (flow_id, node_id, data, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(flow_id, node_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
  ).run(flowId, node.id, JSON.stringify(node), new Date().toISOString(), user);
  return null;
}

// --- Validierung --------------------------------------------------------------

const MAX_TEXT = 4000;

function text(value: unknown, name: string, { optional = false } = {}): string {
  if (value === undefined || value === null) {
    if (optional) return "";
    throw new Error(`${name} fehlt.`);
  }
  if (typeof value !== "string") throw new Error(`${name} muss Text sein.`);
  if (value.length > MAX_TEXT) throw new Error(`${name} ist zu lang (max. ${MAX_TEXT} Zeichen).`);
  return value;
}

/** Nur Links, die der Chat sicher öffnen kann — kein javascript: & Co. */
export function validUrl(url: string): boolean {
  return /^(https?:\/\/[^\s]+|\/[^\s]*|mailto:[^\s]+|tel:[+\d][\d\s/()-]*)$/i.test(url.trim());
}

function target(value: unknown, flowId: string): Target | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object") throw new Error("Ungültiges Sprungziel.");
  const raw = value as Record<string, unknown>;
  const targetFlowId = typeof raw.flow === "string" && raw.flow ? raw.flow : flowId;
  const targetFlow = baseFlows.find((f) => f.id === targetFlowId);
  if (!targetFlow) throw new Error("Das Sprungziel zeigt auf einen Flow, den es nicht gibt.");
  const result: Target = {};
  if (targetFlowId !== flowId) result.flow = targetFlowId;
  if (typeof raw.node === "string" && raw.node) {
    if (!targetFlow.nodes.some((n) => n.id === raw.node)) throw new Error("Das Sprungziel zeigt auf einen Schritt, den es nicht gibt.");
    result.node = raw.node;
  }
  if (!result.flow && !result.node) throw new Error("Das Sprungziel ist leer.");
  return result;
}

const ACTION_TYPES = new Set(["add_tag", "remove_tag", "set_field", "clear_field", "external"]);

function buttons(value: unknown, flowId: string): Button[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) throw new Error("Buttons müssen eine Liste sein.");
  if (value.length > 12) throw new Error("Höchstens 12 Buttons pro Nachricht.");
  return value.map((b, i) => {
    if (!b || typeof b !== "object") throw new Error(`Button ${i + 1} ist ungültig.`);
    const raw = b as Record<string, unknown>;
    const label = text(raw.label, `Beschriftung von Button ${i + 1}`).trim();
    if (!label) throw new Error(`Button ${i + 1} braucht eine Beschriftung.`);
    const button: Button = { label };
    if (Array.isArray(raw.actions) && raw.actions.length) {
      // Aktionen werden im Board nicht bearbeitet, nur mitgeführt.
      if (!raw.actions.every((a) => a && typeof a === "object" && ACTION_TYPES.has((a as Action).type))) {
        throw new Error(`Button ${i + 1} hat ungültige Aktionen.`);
      }
      button.actions = raw.actions as Action[];
    }
    const url = typeof raw.url === "string" ? raw.url.trim() : "";
    if (url) {
      if (!validUrl(url)) throw new Error(`Der Link von „${label}“ ist ungültig. Erlaubt: https://…, /pfad, mailto: oder tel:.`);
      button.url = url;
    }
    const goto = target(raw.goto, flowId);
    if (goto) button.goto = goto;
    if (!button.url && !button.goto) throw new Error(`„${label}“ braucht einen Link oder ein Sprungziel.`);
    return button;
  });
}

function clean(original: Node, raw: Record<string, unknown>, flowId: string): Node {
  switch (original.type) {
    case "message": {
      const image = typeof raw.image === "string" ? raw.image.trim() : "";
      if (image && !validUrl(image)) throw new Error("Die Bild-Adresse ist ungültig.");
      const list = buttons(raw.buttons, flowId);
      return {
        id: original.id,
        type: "message",
        text: text(raw.text, "Text", { optional: true }),
        ...(image ? { image } : {}),
        ...(list?.length ? { buttons: list } : {}),
        next: target(raw.next, flowId),
      };
    }
    case "ask": {
      const retry = text(raw.retryText, "Text bei falscher Eingabe", { optional: true });
      return {
        ...original,
        text: text(raw.text, "Frage"),
        retryText: retry || undefined,
        next: target(raw.next, flowId),
      };
    }
    case "end": {
      const value = text(raw.text, "Text", { optional: true });
      return { id: original.id, type: "end", text: value || null };
    }
    case "delay": {
      const seconds = Number(raw.seconds);
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 60) throw new Error("Wartezeit muss zwischen 0 und 60 Sekunden liegen.");
      return { ...original, seconds, next: target(raw.next, flowId) };
    }
    case "condition":
      return { ...original, then: target(raw.then, flowId), else: target(raw.else, flowId) };
    case "action":
      return { ...original, next: target(raw.next, flowId) };
  }
}
