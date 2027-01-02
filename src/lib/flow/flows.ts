import type { Button, Flow, Node } from "./types";
import { TERMS_URL, PRIVACY_URL } from "../legal";
import { generatedFlows } from "./flows.generated";
import { DOSSIER_UPLOAD_LABEL, DOSSIER_UPLOAD_TEXT, DOSSIER_UPLOAD_URL, isDossierUploadUrl } from "./dossier";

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
export const MAIN_MENU: { flow: string; node: string } = { flow: "tg_welcome", node: "e3782805-c16a-4fbc-844b-0fe61078a0c3" };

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

export const PAYWALL_TEXT =
  "Dieser Bereich ist für Lebenplus-Mitglieder.\n" +
  "Melde dich an und schließ dein Abo ab — oder verlängere es, falls es ausgelaufen ist.\n" +
  "Danach kannst du hier direkt nochmal prüfen.";
export const PAYWALL_BUTTON_LABEL = "Anmelden & Abo";

/**
 * Dieselbe Stelle in der nativen App: ohne Aufforderung zum Kauf
 * (App-Store-Regeln, siehe lib/native-request.ts).
 */
export const NATIVE_PAYWALL_TEXT =
  "Dieser Bereich ist für Lebenplus-Mitglieder mit aktivem Abo.\n" +
  "Falls du schon Mitglied bist, melde dich mit deinem Konto an und prüf hier nochmal.";
export const NATIVE_PAYWALL_BUTTON_LABEL = "Anmelden";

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

/** Rechtstexte: die alten Pfade auf lebenplus-community.ch liefern einen Fehler. */
const LEGAL_LINKS: Record<string, string> = {
  "https://lebenplus-community.ch/allgemeine-geschaftsbedingungen": TERMS_URL,
  "https://lebenplus-community.ch/datenschutzerklarung": PRIVACY_URL,
};
/** Weitere Links auf alte Netlify-Seiten, die jetzt als Tool in der App laufen. */
const NETLIFY_TOOLS: Record<string, string> = {
  "https://jobmarktanalyse.netlify.app": "/tools/jobmarktanalyse",
};
/** Tippfehler in Button-Beschriftungen aus dem Export. */
const LABEL_FIXES: Record<string, string> = {
  "Ärtze ": "Ärzte",
};

export const AGB_FLOW = "content20260412075556_969985"; // 00 - AGB GATE
const AGB_ACCEPT_ACTION = "eacd5d64-a3f3-4d5e-8925-183c80041ea2";
export const AGB_ACCEPT_TAG = "AGB_ACCEPTED";
/** Übersteht "Neu starten": die Chat-Route reicht das Feld in die neue Session weiter. */
export const AGB_FIELD = "_agbAccepted";
const AGB_CHECK_NODE = "web-agb-check";
const DEFAULT_FLOW = "tg_default";
const DEFAULT_FALLBACK_NODE = "web-default-fallback";

/** 1:1-Beratung ohne Abo: im Export endet der Zweig in einem leeren "Start Automation". */
const CONSULTING_CONDITION = "4c706fdd-2b30-4609-9bf6-34434f912834";
const PAYWALL_NODE = "b57fc36b-301c-45c6-bc4c-709ce7c67bf7";

/** Beide „Unterlagen prüfen“-Schritte führen zum geschützten Datei-Upload. */
const DOSSIER_CHECK_NODES = new Set([
  "a46afb4c-2995-4956-ae9c-f2b54d1add66",
  "7ee66d37-e65a-450a-8958-115ca32eaa6e",
]);

/**
 * "Anleitung" im Hauptmenü: Das Telegram-Anleitungsvideo gibt es nicht mehr.
 * Stattdessen führt der Button zur Bild-Anleitung unter /anleitung.
 */
const GUIDE_NODE = "7138435a-b7a8-423b-b57a-850e389bc0a1";
const GUIDE_PAGE = "/anleitung";

const TO_MAIN_MENU: Button = { label: "Zum Hauptmenü", goto: MAIN_MENU };

/**
 * Bewerbungs- und LinkedIn-Guide Schweiz: liegen auf lebenplus-community.ch
 * und werden dort gepflegt. Die App verlinkt sie nur (Inhalte nicht kopieren).
 * Im Menü "Bewerbungen" gibt es dafür einen eigenen Schritt, zusätzlich hängen
 * die beiden Links an den Übersichten der Bewerbungsleitfäden.
 */
const BEWERBUNGSGUIDE_BASE = "https://lebenplus-community.ch/bewerbungsguide/";
export const APPLICATION_GUIDE_URL = `${BEWERBUNGSGUIDE_BASE}bewerbung.html`;
export const LINKEDIN_GUIDE_URL = `${BEWERBUNGSGUIDE_BASE}linkedin.html`;
const APPLICATION_GUIDE: Button = { label: "📘 Bewerbungsguide Schweiz", url: APPLICATION_GUIDE_URL };
const LINKEDIN_GUIDE: Button = { label: "💼 LinkedIn-Guide Schweiz", url: LINKEDIN_GUIDE_URL };
const BEWERBUNGEN_MENU = "5bd7f086-e8b4-48e4-8e66-5b0cf384e403";
const GUIDES_NODE = "web-bewerbungsguides";
const GUIDES_BUTTON: Button = { label: "📘 Guides: Bewerbung & LinkedIn", goto: { node: GUIDES_NODE } };
/** Übersichten "Bewerbungsleitfäden" bzw. "Erfolgsplan-Jobsuche". */
const GUIDE_OVERVIEW_NODES = new Set([
  "4a97f943-a0a3-4b14-84f1-1f7a9f6ee926",
  "2300a71b-f32d-4c52-aee9-a8279e50b8be",
]);
const GUIDES: Node = {
  id: GUIDES_NODE,
  type: "message",
  text:
    "Zwei kompakte Guides für deine Stellensuche in der Schweiz:\n\n" +
    "📘 Bewerbungsguide: Dossier, Lebenslauf, Motivationsschreiben, Zeugnisse, Lohnvorstellung in CHF und Checkliste vor dem Absenden.\n\n" +
    "💼 LinkedIn-Guide: So finden dich Schweizer Recruiter, von Standort und Headline bis „Open to Work“.\n\n" +
    "Online lesen oder als PDF speichern 👇",
  buttons: [
    APPLICATION_GUIDE,
    LINKEDIN_GUIDE,
    { label: "📄 Bewerbungsguide als PDF", url: `${BEWERBUNGSGUIDE_BASE}Lebenplus_Bewerbungsguide_Schweiz.pdf` },
    { label: "📄 LinkedIn-Guide als PDF", url: `${BEWERBUNGSGUIDE_BASE}Lebenplus_LinkedIn-Guide_Schweiz.pdf` },
    { label: "zurück", goto: { node: BEWERBUNGEN_MENU } },
  ],
  next: null,
};

/** Fügt Buttons vor dem ersten "zurück…"-Button ein (sonst am Ende). */
function insertBeforeBack(buttons: Button[], extra: Button[]): Button[] {
  const i = buttons.findIndex((b) => /^zurück/i.test(b.label));
  return i < 0 ? [...buttons, ...extra] : [...buttons.slice(0, i), ...extra, ...buttons.slice(i)];
}

/**
 * Inline-Buttons stecken im Export nur als Platzhalter im Text
 * (<<inline-button-anchor:…>>), ManyChat-Formatierung als <mc-bold>.
 * Beides darf nicht roh im Chat erscheinen.
 */
/**
 * Ziele der Inline-Buttons, 2026-12-29 aus dem ManyChat-Builder ausgelesen
 * (Button-ID = ID im Platzhalter). Sie werden als Link-Buttons angehängt.
 */
/**
 * Kontakt für Versicherungsfragen. Früher ging der Button per Telegram an
 * Marcel. Jetzt schickt ein Klick automatisch eine Mail mit den Kontodaten
 * an uns (Handler "mail:insurance_request" in handlers.ts); auf Wunsch gibt
 * es zusätzlich einen WhatsApp-Button.
 * INSURANCE_WHATSAPP: Nummer im internationalen Format ohne + und Leerzeichen
 * (z. B. 41791234567). Leer = kein WhatsApp-Button.
 */
export const INSURANCE_EMAIL = "lebenschweizconsulting@gmail.com";
const INSURANCE_WHATSAPP = "";
export const INSURANCE_RESULT_FIELD = "_insuranceRequest";
const INSURANCE_CHECK_NODE = "web-insurance-check";
const INSURANCE_SENT_NODE = "web-insurance-sent";
const INSURANCE_LOGIN_NODE = "web-insurance-login";
const INSURANCE_ERROR_NODE = "web-insurance-error";
const INSURANCE_MAIL: Button = {
  label: "📩 Beratung anfragen",
  actions: [{ type: "external", handler: "mail:insurance_request" }],
  goto: { node: INSURANCE_CHECK_NODE },
};
const INSURANCE_WA: Button[] = INSURANCE_WHATSAPP
  ? [
      {
        label: "💬 Per WhatsApp schreiben",
        url: `https://wa.me/${INSURANCE_WHATSAPP}?text=${encodeURIComponent("Hallo, ich komme über Leben+ und habe eine Frage zu meiner Versicherung. Es geht konkret um: ")}`,
      },
    ]
  : [];
const INSURANCE_NODE = "fb112bc4-6ac2-4818-b670-c7c1463ff2bd";

const INLINE_LINKS: Record<string, Button> = {
  // Online-Bewerbungstraining (Google Form)
  "57ee46cb-caba-4f1c-9e73-c529fbb5cf8a": { label: "Zur Anmeldung", url: "https://forms.gle/oGZaJncGzM3psxZH9" },
  "eef665d2-b41e-463f-a20b-2469426b5a25": { label: "Zur Anmeldung", url: "https://forms.gle/oGZaJncGzM3psxZH9" },
  // Netzwerk-Event (Google Form)
  "747fa4e0-5cd8-4af8-88fb-d4c3f4f9a751": { label: "Jetzt anmelden", url: "https://forms.gle/PKMmcuzEXsHfc9Fu7" },
  "e5d1aa3b-8e95-482d-9147-69ee1138e849": { label: "Jetzt anmelden", url: "https://forms.gle/PKMmcuzEXsHfc9Fu7" },
  "e4d81488-54dc-4add-9210-5a0f8e256c71": { label: "Jetzt anmelden", url: "https://forms.gle/PKMmcuzEXsHfc9Fu7" },
  // Podcast-Gast (Google Form)
  "b92e34d5-8b45-474e-af32-e9eb611d60d6": { label: "Zum Bewerbungsformular", url: "https://forms.gle/DMHVaFDtm8NXgqy4A" },
  "5486e209-66d5-4ff1-ab21-106d922ca272": { label: "Zum Bewerbungsformular", url: "https://forms.gle/DMHVaFDtm8NXgqy4A" },
  // Kautionsversicherung
  "a52ab446-2284-41a5-8854-c007410da549": { label: "SwissCaution", url: "https://www.swisscaution.ch/de/" },
  "1353326c-4d89-47b8-a92b-77cb9e2e7f96": { label: "Anbieter vergleichen", url: "https://www.mietkautionschweiz.ch/privatkunden/vergleich" },
  "3f0167a6-8ac2-4472-ac59-243a4d365d9d": { label: "goCaution", url: "https://www.gocaution.ch/de" },
  // Telegram-Kanal (gibt es nur in Telegram)
  "9075111f-36d2-4033-8ec2-8875a245fe59": { label: "Groundzero-Official", url: "https://t.me/+dddtIfHI6oMzMzE0" },
  // Versicherungsfragen: direkt per Mail oder WhatsApp statt Telegram an Marcel
  "5efb25a6-43c5-4965-9e5a-4e1676919f8d": INSURANCE_MAIL,
};
const ANCHOR = /<<inline-button-anchor:([^>]+)>>/g;

/**
 * Bewerbungstraining (tools/bewerbungstraining): Im Export fehlen die
 * Unterlagen der "Leitfäden"-Nachrichten je Phase. Sie hängen hier als
 * Buttons zu den Modulen zum Ausfüllen.
 */
const TRAINING = "/tools/bewerbungstraining/index.html";
const TRAINING_PHASES: Record<string, [string, string][]> = {
  "1": [["Selbstmanagement", "selbstmanagement"], ["Wertehierarchie", "wertehierarchie"], ["Aktions- und Massnahmenplan", "aktionsplan"], ["Bewerbungs-Canvas", "bewerbungs-canvas"]],
  "2": [["Standortbestimmung & Strategie", "standortbestimmung"], ["Storyboard", "storyboard"], ["Netzwerkstrategie", "netzwerkstrategie"], ["Online-Profil", "online-profil"]],
  "3": [["Checkliste Lebenslauf", "checkliste-lebenslauf"], ["Bewerbungsbrief & AIDA", "bewerbungsbrief"], ["Zeugnisse & Referenzen", "zeugnisse-referenzen"], ["Dossier-Feedback", "dossier-feedback"]],
  "4": [["Risikoabklärung", "risikoabklaerung"], ["Erfolgskriterien Interviews", "erfolgskriterien-interviews"], ["Workbook Bewerbungsgespräche", "workbook-bewerbungsgespraeche"], ["Fragenkatalog", "fragenkatalog"]],
  "5": [["Checkliste Bewerbungsgespräche", "checkliste-bewerbungsgespraeche"], ["Checkliste Telefonieren", "checkliste-telefonieren"], ["Bewerbung 4.0 & Video", "bewerbung-4-0"], ["Feedback Bewerbungsvideo", "feedback-bewerbungsvideo"]],
};
// "Leitfäden"-Nachrichten: "Arbeite folgende …", "exklusiv für Mitglieder" oder (Phase 2) nur Titel und Lead.
const TRAINING_TEXT = /^Phase ([1-5]):[^\n]*\n(?:\n?Arbeite folgende|[\s\S]*exklusiv für Mitglieder|Jetzt entwickelst du den Inhalt: Was erzählst du über dich\?$)/;

function trainingButtons(text: string): Button[] {
  const phase = TRAINING_TEXT.exec(text)?.[1];
  if (!phase) return [];
  return [
    ...TRAINING_PHASES[phase].map(([label, slug]): Button => ({ label, url: `${TRAINING}?d=${slug}` })),
    { label: "Alle Module im Überblick", url: `${TRAINING}#phase-${phase}` },
  ];
}

function inlineButtons(text: string): Button[] {
  return [...text.matchAll(ANCHOR)].map((m) => INLINE_LINKS[m[1]]).filter((b): b is Button => Boolean(b));
}

function cleanText(text: string): string {
  return text
    .replace(/[ \t]*<<inline-button-anchor:[^>]*>>/g, "")
    .replace(/<\/?mc-[a-z]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function patchButton(button: Button): Button {
  if (button.label in LABEL_FIXES) button = { ...button, label: LABEL_FIXES[button.label] };
  if (button.url && LEGAL_LINKS[button.url]) return { ...button, url: LEGAL_LINKS[button.url] };
  if (button.url && NETLIFY_TOOLS[button.url]) return { ...button, url: NETLIFY_TOOLS[button.url] };
  const miniApp = button.url ? MINI_APP_URL.exec(button.url)?.[1] : undefined;
  if (miniApp && MINI_APPS[miniApp]) return { ...button, url: MINI_APPS[miniApp] };
  if (button.url === PAYMENT_BOT_URL) return { label: PAYWALL_BUTTON_LABEL, url: ACCOUNT_PAGE };
  if (button.url && TELEGRAM_GROUPS[button.url]) return { ...button, url: `/gruppen/${TELEGRAM_GROUPS[button.url]}` };
  // Im Original springt "Zugriff prüfen" per "Start Automation" in die Abo-Prüfung;
  // das Ziel fehlt im Export und wird hier direkt gesetzt.
  if (button.label === "Zugriff prüfen") return CHECK_ACCESS;
  return button;
}

function patchNode(flowId: string, node: Node): Node {
  node = fixNode(flowId, node);
  // Endet der Chat an einer Nachricht ohne Buttons, bleibt der Nutzer ohne
  // Ausweg stehen. Im Web führt dann immer ein Button zurück ins Hauptmenü.
  if (node.type === "message" && !node.next && !node.buttons?.some((b) => b.goto)) {
    return { ...node, buttons: [...(node.buttons ?? []), TO_MAIN_MENU] };
  }
  return node;
}

function fixNode(flowId: string, node: Node): Node {
  if (node.type === "message") {
    const extra = [...inlineButtons(node.text), ...trainingButtons(node.text)];
    node = { ...node, text: cleanText(node.text), buttons: extra.length ? [...extra, ...(node.buttons ?? [])] : node.buttons };
  } else if (node.type === "ask") {
    node = { ...node, text: cleanText(node.text) };
  }

  if (node.id === CONSULTING_CONDITION && node.type === "condition") {
    return { ...node, else: { node: PAYWALL_NODE } };
  }
  if (flowId === AGB_FLOW && node.id === AGB_ACCEPT_ACTION && node.type === "action") {
    // Im Export fehlen Tag und Sprungziel nach "Ich akzeptiere".
    return {
      ...node,
      actions: [
        { type: "add_tag", tag: AGB_ACCEPT_TAG },
        { type: "set_field", field: AGB_FIELD, value: true },
      ],
      next: MAIN_MENU,
    };
  }
  if (flowId === DEFAULT_FLOW && node.type === "condition") {
    // Freitext, den kein Keyword trifft: im Export fehlt das Ziel, der Chat
    // blieb stumm und die Buttons verschwanden. Jetzt kommt ein Hinweis.
    return { ...node, then: { node: DEFAULT_FALLBACK_NODE }, else: { node: DEFAULT_FALLBACK_NODE } };
  }
  if (node.type === "message" && node.text.includes("Kautionsversicherung jetzt prüfen")) {
    // Die Links stehen im Web als Buttons unter der Nachricht.
    node = {
      ...node,
      text: node.text
        .replace(/hier ist der Link:\n🔗 Kautionsversicherung jetzt prüfen/, "klick unten 👇")
        .replace(/\n\noder hier:/, ""),
    };
  }
  if (node.id === INSURANCE_NODE && node.type === "message") {
    // Kein Telegram-Kontakt zu Marcel mehr: Anfrage direkt per Mail oder WhatsApp.
    const buttons = node.buttons ?? [];
    const i = buttons.findIndex((b) => b === INSURANCE_MAIL);
    node = {
      ...node,
      text: node.text.replace(
        /Zusätzlich haben wir dir[\s\S]*$/,
        "Für Fragen oder eine persönliche Beratung tipp auf „Beratung anfragen“ 👇 Wir bekommen deine Anfrage sofort per Mail " +
          `und melden uns persönlich bei dir${INSURANCE_WA.length ? ". Lieber direkt schreiben? Dann nimm WhatsApp." : "."}`,
      ),
      buttons: i < 0 ? buttons : [...buttons.slice(0, i + 1), ...INSURANCE_WA, ...buttons.slice(i + 1)],
    };
  }
  if (DOSSIER_CHECK_NODES.has(node.id) && node.type === "message") {
    // Klare Aktion zum vorhandenen PDF/Word-Upload in der App, kein manuelles Mailen.
    node = {
      ...node,
      text: DOSSIER_UPLOAD_TEXT,
      buttons: node.buttons?.map((b) => isDossierUploadUrl(b.url) || b.label === "Unterlagen senden"
        ? { ...b, label: DOSSIER_UPLOAD_LABEL, url: DOSSIER_UPLOAD_URL }
        : b),
    };
  }
  if (node.id === BEWERBUNGEN_MENU && node.type === "message" && !node.buttons?.some((b) => b.goto?.node === GUIDES_NODE)) {
    node = { ...node, buttons: insertBeforeBack(node.buttons ?? [], [GUIDES_BUTTON]) };
  }
  if (GUIDE_OVERVIEW_NODES.has(node.id) && node.type === "message" && !node.buttons?.some((b) => b.url === APPLICATION_GUIDE_URL)) {
    node = { ...node, buttons: insertBeforeBack(node.buttons ?? [], [APPLICATION_GUIDE, LINKEDIN_GUIDE]) };
  }
  if (node.id === GUIDE_NODE && node.type === "message") {
    return {
      id: node.id,
      type: "message",
      text: "In wenigen Bildern siehst du, wie Lebenplus funktioniert 👇",
      buttons: [{ label: "📖 Anleitung öffnen", url: GUIDE_PAGE }, ...(node.buttons ?? []).map(patchButton)],
      next: null,
    };
  }
  if (node.type === "message" && node.text === "Hier sehr ihr die Jobmarktanalyse") {
    node = { ...node, text: "Hier seht ihr die Jobmarktanalyse." };
  }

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

/** Ergebnis von "Beratung anfragen" (Versicherung), siehe INSURANCE_MAIL. */
const INSURANCE_NODES: Node[] = [
  {
    id: INSURANCE_CHECK_NODE,
    type: "condition",
    if: { type: "field_is", field: INSURANCE_RESULT_FIELD, value: "sent" },
    then: { node: INSURANCE_SENT_NODE },
    else: { node: "web-insurance-check-login" },
  },
  {
    id: "web-insurance-check-login",
    type: "condition",
    if: { type: "field_is", field: INSURANCE_RESULT_FIELD, value: "no_account" },
    then: { node: INSURANCE_LOGIN_NODE },
    else: { node: INSURANCE_ERROR_NODE },
  },
  {
    id: INSURANCE_SENT_NODE,
    type: "message",
    text: "Danke! Deine Anfrage ist bei uns angekommen ✅\n\nWir melden uns persönlich bei dir, per Mail an {{" + ACCOUNT_FIELD + "}}.",
    buttons: [...INSURANCE_WA, TO_MAIN_MENU],
    next: null,
  },
  {
    id: INSURANCE_LOGIN_NODE,
    type: "message",
    text: "Damit wir dir antworten können, melde dich bitte zuerst an. Danach tippst du nochmal auf „Beratung anfragen“.",
    buttons: [{ label: "Anmelden", url: "/login" }, ...INSURANCE_WA, TO_MAIN_MENU],
    next: null,
  },
  {
    id: INSURANCE_ERROR_NODE,
    type: "message",
    text: `Das Senden hat gerade nicht geklappt. Schreib uns bitte direkt an ${INSURANCE_EMAIL}.`,
    buttons: [...INSURANCE_WA, TO_MAIN_MENU],
    next: null,
  },
];

/** Antwort auf Freitext, den kein Keyword trifft (ersetzt den leeren Default-Reply). */
const DEFAULT_FALLBACK: Node = {
  id: DEFAULT_FALLBACK_NODE,
  type: "message",
  text:
    "Freie Fragen kann ich hier leider noch nicht beantworten. Nutz am besten die Buttons — im Hauptmenü findest du alle Themen.\n\n" +
    "Bei Fragen erreichst du uns unter lebenschweizconsulting@gmail.com.",
  buttons: [TO_MAIN_MENU, { label: "Hilfe", goto: { flow: "content20260411211439_651817" } }],
  next: null,
};

/**
 * Vor dem ersten Hauptmenü müssen AGB und Datenschutz akzeptiert werden.
 * Der Einstieg des Welcome-Flows prüft das; Sprünge ins Hauptmenü (MAIN_MENU)
 * gehen direkt auf den Menü-Schritt und fragen nicht erneut.
 */
const AGB_CHECK: Node = {
  id: AGB_CHECK_NODE,
  type: "condition",
  if: {
    type: "any",
    of: [
      { type: "has_tag", tag: AGB_ACCEPT_TAG },
      { type: "field_is", field: AGB_FIELD, value: true },
    ],
  },
  then: MAIN_MENU,
  else: { flow: AGB_FLOW },
};

/** Im Web tippt man eher "Menü" als "/start". */
const MENU_KEYWORDS = ["menü", "menu", "hauptmenü", "hauptmenu"];

export const flows: Flow[] = generatedFlows.map((flow) => ({
  ...flow,
  ...(flow.id === MAIN_MENU.flow ? { entry: AGB_CHECK_NODE } : {}),
  trigger: flow.trigger?.isWelcome
    ? { ...flow.trigger, keywords: [...(flow.trigger.keywords ?? []), ...MENU_KEYWORDS] }
    : flow.trigger,
  nodes: [
    ...flow.nodes.map((node) => patchNode(flow.id, node)),
    ...(flow.id === DEFAULT_FLOW ? [DEFAULT_FALLBACK] : []),
    ...(flow.id === MAIN_MENU.flow ? [AGB_CHECK] : []),
    ...(flow.nodes.some((n) => n.id === BEWERBUNGEN_MENU) ? [GUIDES] : []),
    ...(flow.nodes.some((n) => n.id === INSURANCE_NODE) ? INSURANCE_NODES : []),
  ],
}));
