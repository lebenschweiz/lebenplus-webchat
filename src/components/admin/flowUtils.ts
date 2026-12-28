import type { Action, Condition, Flow, Node, Target } from "@/lib/flow/types";

/**
 * Reine Hilfsfunktionen fürs Prozessboard: Ausgänge eines Schritts,
 * Spalten-Layout, Beschriftungen und Suche. Kein React, damit sich das
 * leicht prüfen lässt.
 */

export interface Port {
  key: string;
  label: string;
  kind: "next" | "button" | "then" | "else";
  target: Target | null | undefined;
  url?: string;
}

/** Alle Ausgänge eines Schritts in Anzeige-Reihenfolge. */
export function ports(node: Node): Port[] {
  switch (node.type) {
    case "message": {
      const list: Port[] = (node.buttons ?? []).map((b, i) => ({
        key: `b${i}`,
        label: b.label,
        kind: "button",
        target: b.goto,
        url: b.url,
      }));
      if (node.next) list.push({ key: "next", label: "Weiter", kind: "next", target: node.next });
      return list;
    }
    case "ask":
      return node.next ? [{ key: "next", label: "Nach der Antwort", kind: "next", target: node.next }] : [];
    case "condition":
      return [
        { key: "then", label: "Ja", kind: "then", target: node.then },
        { key: "else", label: "Nein", kind: "else", target: node.else },
      ];
    case "action":
    case "delay":
      return node.next ? [{ key: "next", label: "Weiter", kind: "next", target: node.next }] : [];
    case "end":
      return [];
  }
}

export interface Resolved {
  flowId: string;
  nodeId: string;
}

/** Wie die Engine: fehlender Flow = aktueller, fehlender Node = Start des Flows. */
export function resolve(target: Target | null | undefined, flowId: string, flows: Flow[]): Resolved | null {
  if (!target) return null;
  const id = target.flow ?? flowId;
  const flow = flows.find((f) => f.id === id);
  if (!flow) return null;
  return { flowId: id, nodeId: target.node ?? flow.entry };
}

/**
 * Spalten nach Schrittweite ab dem Start (Breitensuche). Schritte, die vom
 * Start aus nicht erreichbar sind, bekommen eigene Bäume darunter.
 */
export function layout(flow: Flow, flows: Flow[]): Node[][] {
  const byId = new Map(flow.nodes.map((n) => [n.id, n]));
  const depth = new Map<string, number>();
  const order: string[] = [];

  const walk = (root: string) => {
    if (depth.has(root) || !byId.has(root)) return;
    depth.set(root, 0);
    const queue = [root];
    while (queue.length) {
      const id = queue.shift()!;
      order.push(id);
      for (const port of ports(byId.get(id)!)) {
        const to = resolve(port.target, flow.id, flows);
        if (!to || to.flowId !== flow.id || depth.has(to.nodeId) || !byId.has(to.nodeId)) continue;
        depth.set(to.nodeId, depth.get(id)! + 1);
        queue.push(to.nodeId);
      }
    }
  };

  walk(flow.entry);
  for (const node of flow.nodes) walk(node.id);

  const columns: Node[][] = [];
  for (const id of order) {
    const d = depth.get(id)!;
    (columns[d] ??= []).push(byId.get(id)!);
  }
  return columns;
}

/** Schritte, auf die nirgends etwas zeigt (außer dem Start). */
export function orphans(flows: Flow[]): Set<string> {
  const targeted = new Set<string>();
  for (const flow of flows) {
    targeted.add(`${flow.id}/${flow.entry}`);
    for (const node of flow.nodes) {
      for (const port of ports(node)) {
        const to = resolve(port.target, flow.id, flows);
        if (to) targeted.add(`${to.flowId}/${to.nodeId}`);
      }
    }
  }
  const result = new Set<string>();
  for (const flow of flows) for (const node of flow.nodes) if (!targeted.has(`${flow.id}/${node.id}`)) result.add(`${flow.id}/${node.id}`);
  return result;
}

export const TYPE_LABEL: Record<Node["type"], string> = {
  message: "Nachricht",
  ask: "Frage",
  condition: "Bedingung",
  action: "Aktion",
  delay: "Warten",
  end: "Ende",
};

export const TYPE_COLOR: Record<Node["type"], string> = {
  message: "bg-blue-500",
  ask: "bg-violet-500",
  condition: "bg-amber-500",
  action: "bg-emerald-500",
  delay: "bg-slate-400",
  end: "bg-rose-500",
};

/** Kurzer Name eines Schritts für Auswahllisten und Sprung-Chips. */
export function summary(node: Node): string {
  const first = (s: string | null | undefined) => (s ?? "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  const cut = (s: string) => (s.length > 48 ? `${s.slice(0, 47)}…` : s);
  switch (node.type) {
    case "message":
      return cut(first(node.text) || (node.buttons?.length ? `Buttons: ${node.buttons.map((b) => b.label).join(", ")}` : "(leere Nachricht)"));
    case "ask":
      return cut(first(node.text) || `Frage → ${node.field}`);
    case "condition":
      return cut(describeCondition(node.if));
    case "action":
      return cut(node.actions.length ? node.actions.map(describeAction).join(", ") : "(keine Aktion)");
    case "delay":
      return `${node.seconds} s warten`;
    case "end":
      return cut(first(node.text) || "Ende");
  }
}

export function describeCondition(c: Condition): string {
  switch (c.type) {
    case "has_tag":
      return `hat Tag „${c.tag}“`;
    case "field_is":
      return `${c.field} = ${JSON.stringify(c.value)}`;
    case "field_set":
      return `${c.field} ist gesetzt`;
    case "all":
      return c.of.map(describeCondition).join(" UND ");
    case "any":
      return c.of.map(describeCondition).join(" ODER ");
    case "not":
      return `NICHT (${describeCondition(c.of)})`;
  }
}

export function describeAction(a: Action): string {
  switch (a.type) {
    case "add_tag":
      return `Tag „${a.tag}“ setzen`;
    case "remove_tag":
      return `Tag „${a.tag}“ entfernen`;
    case "set_field":
      return `${a.field} = ${a.value === "$input" ? "Eingabe" : JSON.stringify(a.value)}`;
    case "clear_field":
      return `${a.field} leeren`;
    case "external":
      return `Server: ${a.handler}`;
  }
}

/** Durchsuchbarer Text eines Schritts: Texte, Button-Beschriftungen, Links, Felder. */
export function searchText(node: Node): string {
  const parts: string[] = [node.id];
  switch (node.type) {
    case "message":
      parts.push(node.text, node.image ?? "");
      for (const b of node.buttons ?? []) parts.push(b.label, b.url ?? "");
      break;
    case "ask":
      parts.push(node.text, node.field, node.retryText ?? "");
      break;
    case "condition":
      parts.push(describeCondition(node.if));
      break;
    case "action":
      parts.push(...node.actions.map(describeAction));
      break;
    case "end":
      parts.push(node.text ?? "");
      break;
    case "delay":
      break;
  }
  return parts.join("\n").toLowerCase();
}

export interface LinkEntry {
  flowId: string;
  nodeId: string;
  label: string;
  url: string;
}

/** Alle Link-Buttons und Bilder über alle Flows. */
export function allLinks(flows: Flow[]): LinkEntry[] {
  const list: LinkEntry[] = [];
  for (const flow of flows) {
    for (const node of flow.nodes) {
      if (node.type !== "message") continue;
      for (const b of node.buttons ?? []) if (b.url) list.push({ flowId: flow.id, nodeId: node.id, label: b.label, url: b.url });
      if (node.image) list.push({ flowId: flow.id, nodeId: node.id, label: "Bild", url: node.image });
    }
  }
  return list;
}

/** Interne Links (/tools/…) sind keine echten Fremdseiten. */
export function linkKind(url: string): "intern" | "extern" | "telegram" {
  if (url.startsWith("/")) return "intern";
  if (/t\.me\//i.test(url)) return "telegram";
  return "extern";
}
