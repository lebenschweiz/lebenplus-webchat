import type { Button, Flow, Node, OutMessage } from "../flow/types";
import { DOSSIER_UPLOAD_LABEL, DOSSIER_UPLOAD_TEXT, DOSSIER_UPLOAD_URL, isDossierUploadUrl, isLegacyDossierText } from "../flow/dossier";
import type { Lang } from "./lang";
import { FLOW_TEXTS_EN } from "./flows-en";
import { FLOW_TEXTS_RU } from "./flows-ru";
import { translate } from "./ui";
import { NATIVE_PAYWALL_BUTTON_LABEL, NATIVE_PAYWALL_TEXT, PAYWALL_BUTTON_LABEL, PAYWALL_TEXT } from "../flow/flows";

/**
 * Übersetzung der Chat-Flows.
 *
 * Die Flows bleiben deutsch im Code und im Prozessboard. Für Englisch und Russisch wird
 * beim Bauen der Engine eine Kopie erzeugt, in der Texte und Button-Labels
 * über FLOW_TEXTS_RU ersetzt sind. Node-IDs bleiben gleich, deshalb kann man
 * mitten im Gespräch die Sprache wechseln. Was (noch) keine Übersetzung hat,
 * bleibt deutsch.
 */
const FLOW_TEXTS: Record<Exclude<Lang, "de">, Record<string, string>> = { en: FLOW_TEXTS_EN, ru: FLOW_TEXTS_RU };

/** Zusätzliche Eingaben, die in der jeweiligen Sprache denselben Flow starten. */
const KEYWORDS: Record<Exclude<Lang, "de">, Record<string, string[]>> = {
  en: { "menü": ["main menu"] },
  ru: { "menü": ["меню", "главное меню"], hilfe: ["помощь"], start: ["старт", "начать"] },
};

export function flowText(lang: Lang, de: string): string {
  if (lang === "de") return de;
  return FLOW_TEXTS[lang][de] ?? translate(lang, de);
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
        ...flow.trigger.keywords.flatMap((k) => KEYWORDS[lang][k] ?? []),
      ],
    },
  }));
}

/**
 * Für den gespeicherten Verlauf: Nachrichten, die noch in der anderen Sprache
 * abgelegt sind (Gespräch vor dem Sprachwechsel), soweit möglich übersetzen.
 */
export function translateMessages(messages: OutMessage[], lang: Lang): OutMessage[] {
  // Erst zurück auf Deutsch (falls in einer anderen Sprache gespeichert), dann in die aktuelle Sprache.
  const tr = (text: string) => flowText(lang, backToGerman(text));
  return messages.map((m) => {
    if (m.role === "system") return m;
    if (m.kind === "choices") {
      // Bestehende Dossier-Nachrichten (z. B. nach einem Deployment oder Sprachwechsel)
      // zeigen die neue Upload-Aktion ebenfalls; Reihenfolge und andere Buttons bleiben gleich.
      const legacyDossier = m.buttons.some((b) => isDossierUploadUrl(b.url)) && isLegacyDossierText(backToGerman(m.text));
      return {
        ...m,
        text: legacyDossier ? flowText(lang, DOSSIER_UPLOAD_TEXT) : tr(m.text),
        buttons: m.buttons.map((b) => legacyDossier && isDossierUploadUrl(b.url)
          ? { ...b, label: flowText(lang, DOSSIER_UPLOAD_LABEL), url: DOSSIER_UPLOAD_URL }
          : { ...b, label: tr(b.label) }),
      };
    }
    return { ...m, text: tr(m.text) };
  });
}

let reverse: Map<string, string> | null = null;
/** In einer anderen Sprache gespeicherte Nachrichten nach dem Wechsel zurück auf Deutsch zeigen. */
function backToGerman(text: string): string {
  if (!reverse) {
    reverse = new Map();
    for (const texts of Object.values(FLOW_TEXTS)) {
      for (const [de, other] of Object.entries(texts)) if (!reverse.has(other)) reverse.set(other, de);
    }
  }
  return reverse.get(text) ?? text;
}

/**
 * In der nativen App: Paywall-Nachrichten im Chat ohne Aufforderung zum Kauf
 * zeigen (App-Store-Regeln). Erwartet bereits übersetzte Nachrichten.
 */
export function withoutPurchasePath(messages: OutMessage[], lang: Lang): OutMessage[] {
  const paywall = flowText(lang, PAYWALL_TEXT);
  const label = flowText(lang, PAYWALL_BUTTON_LABEL);
  return messages.map((m) => {
    if (m.role === "system" || m.kind !== "choices" || m.text !== paywall) return m;
    return {
      ...m,
      text: flowText(lang, NATIVE_PAYWALL_TEXT),
      buttons: m.buttons.map((b) => (b.label === label ? { ...b, label: flowText(lang, NATIVE_PAYWALL_BUTTON_LABEL) } : b)),
    };
  });
}
