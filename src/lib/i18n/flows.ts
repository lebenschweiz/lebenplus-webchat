import type { Button, Flow, Node, OutMessage } from "../flow/types";
import type { Lang } from "./lang";
import { FLOW_TEXTS_RU } from "./flows-ru";
import { translate } from "./ui";

/**
 * Übersetzung der Chat-Flows.
 *
 * Die Flows bleiben deutsch im Code und im Prozessboard. Für Russisch wird
 * beim Bauen der Engine eine Kopie erzeugt, in der Texte und Button-Labels
 * über FLOW_TEXTS_RU ersetzt sind. Node-IDs bleiben gleich, deshalb kann man
 * mitten im Gespräch die Sprache wechseln. Was (noch) keine Übersetzung hat,
 * bleibt deutsch.
 */
/** Zusätzliche Eingaben, die auf Russisch denselben Flow starten. */
const KEYWORDS_RU: Record<string, string[]> = {
  "menü": ["меню", "главное меню"],
  hilfe: ["помощь"],
  start: ["старт", "начать"],
};

export function flowText(lang: Lang, de: string): string {
  if (lang === "de") return de;
  return FLOW_TEXTS_RU[de] ?? translate(lang, de);
}

function button(lang: Lang, b: Button): Button {
  return { ...b, label: flowText(lang, b.label) };
}

function node(lang: Lang, n: Node): Node {
  switch (n.type) {
    case "message":
      return { ...n, text: flowText(lang, n.text), buttons: n.buttons?.map((b) => button(lang, b)) };
    case "ask":
      return { ...n, text: flowText(lang, n.text), retryText: n.retryText ? flowText(lang, n.retryText) : n.retryText };
    case "end":
      return { ...n, text: n.text ? flowText(lang, n.text) : n.text };
    default:
      return n;
  }
}

export function translateFlows(flows: Flow[], lang: Lang): Flow[] {
  if (lang === "de") return flows;
  return flows.map((flow) => ({
    ...flow,
    nodes: flow.nodes.map((n) => node(lang, n)),
    trigger: flow.trigger && {
      ...flow.trigger,
      // Deutsche Schlüsselwörter bleiben gültig (z. B. "Hauptmenü" vom Menü-Knopf).
      keywords: flow.trigger.keywords && [
        ...flow.trigger.keywords,
        ...flow.trigger.keywords.flatMap((k) => KEYWORDS_RU[k] ?? []),
      ],
    },
  }));
}

/**
 * Für den gespeicherten Verlauf: Nachrichten, die noch in der anderen Sprache
 * abgelegt sind (Gespräch vor dem Sprachwechsel), soweit möglich übersetzen.
 */
export function translateMessages(messages: OutMessage[], lang: Lang): OutMessage[] {
  const tr = lang === "de" ? backToGerman : (text: string) => flowText(lang, text);
  return messages.map((m) => {
    if (m.role === "system") return m;
    if (m.kind === "choices") {
      return { ...m, text: tr(m.text), buttons: m.buttons.map((b) => ({ ...b, label: tr(b.label) })) };
    }
    return { ...m, text: tr(m.text) };
  });
}

let reverse: Map<string, string> | null = null;
/** Russisch gespeicherte Nachrichten nach dem Wechsel zurück auf Deutsch zeigen. */
function backToGerman(text: string): string {
  if (!reverse) {
    reverse = new Map();
    for (const [de, ru] of Object.entries(FLOW_TEXTS_RU)) if (!reverse.has(ru)) reverse.set(ru, de);
  }
  return reverse.get(text) ?? text;
}
