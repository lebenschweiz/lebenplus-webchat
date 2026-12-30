import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { FlowEngine } from "@/lib/flow/engine";
import { externalContext } from "@/lib/flow/handlers";
import { currentFlows } from "@/lib/flow/overrides";
import { AGB_FIELD, ACCOUNT_FIELD, PAYWALL_FIELD } from "@/lib/flow/flows";
import { assistantEnabled, membersAllowed } from "@/lib/assistant/config";
import type { InlineAssistantAccess } from "@/lib/assistant/messages";
import { store } from "@/lib/store";
import { accountFields, withAccount } from "@/lib/auth/chat";
import type { OutMessage, Session } from "@/lib/flow/types";
import { translateFlows, translateMessages } from "@/lib/i18n/flows";
import { langFromCookieHeader, type Lang } from "@/lib/i18n/lang";
import { translate } from "@/lib/i18n/ui";

// node:sqlite laeuft nicht im Edge-Runtime.
export const runtime = "nodejs";

/**
 * Engine neu bauen, sobald im Prozessboard etwas gespeichert wurde —
 * currentFlows() liefert bis dahin dasselbe Array zurueck.
 */
const cached = new Map<Lang, { flows: ReturnType<typeof currentFlows>; engine: FlowEngine }>();
/** Je Sprache eine Engine; die Flows sind dieselben, nur Texte und Labels übersetzt. */
function engine(lang: Lang): FlowEngine {
  const flows = currentFlows();
  let entry = cached.get(lang);
  if (entry?.flows !== flows) {
    entry = { flows, engine: new FlowEngine(translateFlows(flows, lang), externalContext) };
    cached.set(lang, entry);
  }
  return entry.engine;
}

const COOKIE = "chat_session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 Tage

interface ChatRequest {
  text?: string;
  buttonIndex?: number;
  /** Modern clients handle unknown free text in the separate, consent-gated AI endpoint. */
  inlineAssistant?: boolean;
  /** Einen Schritt zurueck. */
  back?: boolean;
  /** Verlauf verwerfen und neu am Welcome-Flow starten. */
  reset?: boolean;
  /** Wie reset, löscht den bisherigen Verlauf aber endgültig aus der Datenbank. */
  clear?: boolean;
}

interface ChatPayload {
  sessionId: string;
  messages: OutMessage[];
  awaiting: Session["awaiting"];
  /** Steuert den Zurueck-Button im Client. */
  canGoBack: boolean;
  /** true = `messages` ist der komplette Verlauf, nicht nur die Ergaenzung. */
  full?: boolean;
  inlineAssistant?: InlineAssistantAccess;
}

function respond(payload: ChatPayload, lang: Lang) {
  const response = NextResponse.json({ ...payload, messages: translateMessages(payload.messages, lang) });
  response.cookies.set(COOKIE, payload.sessionId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}

async function startFresh(lang: Lang, sessionId: string, carry: Session["fields"] = {}) {
  const { session, messages } = engine(lang).start(sessionId, { ...carry, ...(await accountFields()) });
  store.clearSnapshots(sessionId);
  store.save(session);
  store.appendMessages(sessionId, messages);
  return { session, messages };
}

/** Verlauf einer bestehenden Session laden (oder eine neue starten). */
export async function GET(request: Request) {
  const lang = langFromCookieHeader(request.headers.get("cookie"));
  const cookie = readCookie(request);
  const existing = cookie ? store.load(cookie) : null;

  if (!existing) {
    const id = cookie ?? randomUUID();
    const { session, messages } = await startFresh(lang, id);
    return respond({ sessionId: id, messages, awaiting: session.awaiting, canGoBack: false, full: true }, lang);
  }

  return respond({
    sessionId: existing.id,
    messages: store.history(existing.id),
    awaiting: existing.awaiting,
    canGoBack: store.hasSnapshot(existing.id),
    full: true,
  }, lang);
}

export async function POST(request: Request) {
  const lang = langFromCookieHeader(request.headers.get("cookie"));
  let body: ChatRequest;
  try {
    body = (await request.json()) as ChatRequest;
    if (!body || typeof body !== "object" || Array.isArray(body) || (body.text !== undefined && typeof body.text !== "string")) throw new Error("invalid body");
  } catch {
    return NextResponse.json({ error: "Ungueltiger Request-Body" }, { status: 400 });
  }

  const sessionId = readCookie(request) ?? randomUUID();

  if (body.reset || body.clear) {
    const id = randomUUID();
    // Wer die AGB schon akzeptiert hat, wird beim Neustart nicht erneut gefragt.
    const previous = store.load(sessionId);
    const accepted = previous?.tags.includes("AGB_ACCEPTED") || previous?.fields[AGB_FIELD] === true;
    if (body.clear) store.deleteSession(sessionId);
    const { session, messages } = await startFresh(lang, id, accepted ? { [AGB_FIELD]: true } : {});
    return respond({ sessionId: id, messages, awaiting: session.awaiting, canGoBack: false, full: true }, lang);
  }

  const current = store.load(sessionId);
  if (!current) {
    const { session, messages } = await startFresh(lang, sessionId);
    return respond({ sessionId, messages, awaiting: session.awaiting, canGoBack: false, full: true }, lang);
  }

  if (body.back) {
    const previous = store.popSnapshot(sessionId);
    if (!previous) {
      return respond({
        sessionId,
        messages: store.history(sessionId),
        awaiting: current.awaiting,
        canGoBack: false,
        full: true,
      }, lang);
    }
    store.truncateMessagesAfter(sessionId, previous.lastMessageId);
    store.save(previous.session);
    return respond({
      sessionId,
      messages: store.history(sessionId),
      awaiting: previous.session.awaiting,
      canGoBack: store.hasSnapshot(sessionId),
      full: true,
    }, lang);
  }

  if (typeof body.buttonIndex !== "number" && (typeof body.text !== "string" || !body.text.trim())) {
    return NextResponse.json({ error: "text oder buttonIndex erforderlich" }, { status: 400 });
  }

  try {
    const fields = await accountFields();
    const flowEngine = engine(lang);
    const accepted = current.tags.includes("AGB_ACCEPTED") || current.fields[AGB_FIELD] === true;
    if (body.inlineAssistant === true && accepted && flowEngine.isFreeQuestion(current, body)) {
      const access: InlineAssistantAccess = !fields[ACCOUNT_FIELD] ? "login"
        : !fields[PAYWALL_FIELD] && !membersAllowed() ? "premium"
        : !assistantEnabled() ? "unavailable" : "ready";
      // Never store the free question, change the guided flow, or invoke a provider here.
      // POST /api/assistent handles consent, privacy, actual auth, limits and billing.
      return respond({
        sessionId, messages: [], awaiting: current.awaiting,
        canGoBack: store.hasSnapshot(sessionId), inlineAssistant: access,
      }, lang);
    }
    // Zustand vor der Eingabe sichern, damit "Zurueck" ihn wiederherstellen kann.
    store.pushSnapshot(current);
    const { session, messages } = await flowEngine.handleInput(withAccount(current, fields), {
      text: body.text,
      buttonIndex: body.buttonIndex,
    });
    store.save(session);
    store.appendMessages(sessionId, messages);
    return respond({
      sessionId,
      messages,
      awaiting: session.awaiting,
      canGoBack: store.hasSnapshot(sessionId),
    }, lang);
  } catch (error) {
    console.error("Flow-Fehler:", error);
    return NextResponse.json({ error: translate(lang, "Der Flow konnte nicht fortgesetzt werden.") }, { status: 500 });
  }
}

function readCookie(request: Request): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  const match = header.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}
