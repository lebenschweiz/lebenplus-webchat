import type { Button, Flow, Node } from "./types";
import { generatedFlows } from "./flows.generated";

/**
 * Die Flows stammen 1:1 aus der ManyChat-Automation und werden von
 * `scripts/convert-manychat.mjs` aus den Dumps in data/manychat/ erzeugt.
 *
 * Diese Datei ist der Ort für Anpassungen, die im Web-Chat nötig sind und
 * im Original keine Entsprechung haben — sie überschreiben gezielt einzelne
 * Stellen, ohne die generierte Datei anzufassen.
 */

/**
 * Im Original prüft die Paywall ein Feld, das Telegram/Stripe setzt. Hier
 * schreibt es die Chat-Route bei jeder Eingabe aus dem angemeldeten Konto,
 * siehe `accountFields` in lib/auth/chat.ts.
 */
export const PAYWALL_FIELD = "ActiveSubscription";

/** E-Mail des angemeldeten Kontos; ersetzt im Web-Chat die Telegram-ID. */
export const ACCOUNT_FIELD = "_accountEmail";

const VERIFY_FLOW = "content20251123151913_895281"; // GW_Verify_Subscription
const VERIFY_SUCCESS_NODE = "25748c95-748f-4dd3-9ecf-68d65d22b655";
const VERIFY_UNKNOWN_NODE = "1814af77-2ec3-4829-9b42-ae12dcc0581a";
const MAIN_MENU: { flow: string; node: string } = { flow: "tg_welcome", node: "e3782805-c16a-4fbc-844b-0fe61078a0c3" };

/** Telegram-Zahlungsbot aus dem Original; im Web übernimmt das die Kontoseite. */
const PAYMENT_BOT_URL = "https://t.me/lebenplus_bot";
const ACCOUNT_PAGE = "/konto";

/**
 * Mini-Apps von @gehalt_bot, die schon als geschütztes Tool in der App laufen
 * (siehe lib/tools.ts).
 */
const MINI_APPS: Record<string, string> = {
  einwanderungscheckliste: "/tools/einwanderungscheckliste",
  autoguideswiss: "/tools/autoguideswiss",
  bewerbungsenden: "/tools/bewerbungsenden",
  bewilligungsberatung: "/tools/bewilligungsberatung",
  bruttonettorechner: "/tools/bruttonettorechner",
  budget_rechner: "/tools/budget-rechner",
  drei_saeulen_prinzip: "/tools/drei-saeulen-prinzip",
  gehaltsrechner: "/tools/gehaltsrechner",
  immobilieninvestmentguide: "/tools/immobilieninvestmentguide",
  immobilienkaufpreismonitor: "/tools/immobilienkaufpreismonitor",
  job_ampel_schweiz: "/tools/job-ampel-schweiz",
  jobmarktanalyse: "/tools/jobmarktanalyse",
  jobportaleswiss: "/tools/jobportaleswiss",
  kitakostenrechner: "/tools/kitakostenrechner",
  lagerraumguide: "/tools/lagerraumguide",
  mietpreisrechner: "/tools/mietpreisrechner",
  recruiteranfrage: "/tools/recruiteranfrage",
  selbststaendigkeitsguide: "/tools/selbststaendigkeitsguide",
  umzugsratgeber: "/tools/umzugsratgeber",
  versicherungsguide: "/tools/versicherungsguide",
  wohnortwahlanalyse: "/tools/wohnortwahlanalyse",
  wohnungsfinder: "/tools/wohnungsfinder",
};
const MINI_APP_URL = /^(?:https?:\/\/)?t\.me\/gehalt_bot\/([\w-]+)/i;

const PAYWALL_TEXT =
  "Dieser Bereich ist für Lebenplus-Mitglieder.\n" +
  "Melde dich an und schließ dein Abo ab — oder verlängere es, falls es ausgelaufen ist.\n" +
  "Danach kannst du hier direkt nochmal prüfen.";

/** Fragt Stripe sofort neu ab (statt des Caches) und springt in die Abo-Prüfung. */
const CHECK_ACCESS: Button = {
  label: "Zugriff prüfen",
  actions: [{ type: "external", handler: "stripe:verify_subscription" }],
  goto: { flow: VERIFY_FLOW },
};

/**
 * Die Telegram-Gruppen des Originals laufen im Web als eigene Gruppenchats
 * (siehe lib/groups.ts). Zugeordnet ueber Einladungslink bzw. Gruppenname.
 */
const TELEGRAM_GROUPS: Record<string, string> = {
  "https://t.me/+ZMxu9z7_Jj9iZmI0": "jobs",
  "https://t.me/+ZjuXPFAtcCwzOTA0": "wohnen",
  "https://t.me/+_tH4TJ6Tn1NkNjI8": "selbststaendige",
  "https://t.me/+SEkVf5FSDtE5ZDZk": "eltern",
  "https://t.me/+4HcsYSheYpZhZGE0": "lpg-core",
};
const GROUP_NAMES: Record<string, string> = {
  Jobs: "jobs",
  Wohnen: "wohnen",
  "Selbstständige": "selbststaendige",
  Eltern: "eltern",
  "LPG Core": "lpg-core",
};
/** "Über folgenden Link kommst du zur Chatgruppe [Wohnen - L1] <<inline-button-anchor:…>>" */
const GROUP_LINK_TEXT = /^Über folgenden Link kommst du zur Chat\w* \[(.+?) - L\d\]/;

function patchButton(button: Button): Button {
  const miniApp = button.url ? MINI_APP_URL.exec(button.url)?.[1] : undefined;
  if (miniApp && MINI_APPS[miniApp]) return { ...button, url: MINI_APPS[miniApp] };
  if (button.url === PAYMENT_BOT_URL) return { label: "Anmelden & Abo", url: ACCOUNT_PAGE };
  if (button.url && TELEGRAM_GROUPS[button.url]) return { ...button, url: `/gruppen/${TELEGRAM_GROUPS[button.url]}` };
  // Im Original springt "Zugriff prüfen" per "Start Automation" in die Abo-Prüfung;
  // das Ziel fehlt im Export und wird hier direkt gesetzt.
  if (button.label === "Zugriff prüfen") return CHECK_ACCESS;
  return button;
}

function patchNode(flowId: string, node: Node): Node {
  if (flowId === VERIFY_FLOW) {
    // Wer zugeordnet werden kann, entscheidet hier das Konto statt der Telegram-ID.
    if (node.type === "condition" && node.if.type === "field_set" && node.if.field === "TG_ID") {
      return { ...node, if: { type: "field_set", field: ACCOUNT_FIELD } };
    }
    if (node.id === VERIFY_UNKNOWN_NODE) {
      return {
        id: node.id,
        type: "message",
        text: "Dafür musst du angemeldet sein. Melde dich mit deiner E-Mail-Adresse oder deinem Google-Konto an — danach kannst du hier direkt nochmal prüfen.",
        buttons: [
          { label: "Anmelden", url: "/login" },
          CHECK_ACCESS,
        ],
        next: null,
      };
    }
    if (node.id === VERIFY_SUCCESS_NODE) {
      return {
        id: node.id,
        type: "message",
        text: "Dein Abo ist aktiv ✅ Du hast Zugriff auf alle Inhalte.",
        buttons: [{ label: "Zum Hauptmenü", goto: MAIN_MENU }],
        next: null,
      };
    }
  }

  if (node.type === "message") {
    // Der Link steckte im Original in einem Inline-Button, der im Export fehlt.
    const group = GROUP_LINK_TEXT.exec(node.text)?.[1];
    if (group && GROUP_NAMES[group]) {
      return {
        ...node,
        text: `Hier geht's zur Chatgruppe ${group}.`,
        buttons: [{ label: "Gruppe öffnen", url: `/gruppen/${GROUP_NAMES[group]}` }],
      };
    }
  }

  if (node.type === "message" && node.buttons?.some((b) => b.url === PAYMENT_BOT_URL)) {
    return { ...node, text: PAYWALL_TEXT, buttons: node.buttons.map(patchButton) };
  }
  if (node.type === "message" && node.buttons) {
    return { ...node, buttons: node.buttons.map(patchButton) };
  }
  return node;
}

export const flows: Flow[] = generatedFlows.map((flow) => ({
  ...flow,
  nodes: flow.nodes.map((node) => patchNode(flow.id, node)),
}));
