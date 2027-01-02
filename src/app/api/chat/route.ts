import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { FlowEngine } from "@/lib/flow/engine";
import { externalContext } from "@/lib/flow/handlers";
import { currentFlows } from "@/lib/flow/overrides";
import { AGB_FIELD, AGB_FLOW, MAIN_MENU, ACCOUNT_FIELD, PAYWALL_FIELD } from "@/lib/flow/flows";
import { acceptTerms, termsAccepted, visibleChatHistory } from "@/lib/flow/terms";
import { assistantEnabled, membersAllowed } from "@/lib/assistant/config";
import type { InlineAssistantAccess } from "@/lib/assistant/messages";
import { store } from "@/lib/store";
import { accountFields, withAccount } from "@/lib/auth/chat";
import { currentUser } from "@/lib/auth/session";
import { PREVIEW_TOPICS } from "@/lib/preview";
import type { OutMessage, Session } from "@/lib/flow/types";
import { translateFlows, translateMessages, withoutPurchasePath } from "@/lib/i18n/flows";
import { isNativeRequest } from "@/lib/native-request";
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
  /** Explicit confirmation in the agreement dialog, never inferred from a menu click. */
  acceptTerms?: boolean;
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
  loginRequired?: boolean;
}

async function respond(payload: ChatPayload, lang: Lang) {
  const translated = translateMessages(visibleChatHistory(payload.messages), lang);
  // In der App kein Kaufweg (App-Store-Regeln), siehe lib/native-request.ts.
  const messages = (await isNativeRequest()) ? withoutPurchasePath(translated, lang) : translated;
  const response = NextResponse.json({ ...payload, termsRequired: !termsAccepted(store.load(payload.sessionId)), messages }, { headers: { "Cache-Control": "private, no-store" } });
  response.cookies.set(COOKIE, payload.sessionId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}

async function startFresh(lang: Lang, sessionId: string, carry: Session["fields"] = {}) {
  // Show the main menu as a read-only preview. No consent is created here.
  const flowEngine = engine(lang);
  const { session, messages } = flowEngine.runFrom(MAIN_MENU, { ...flowEngine.newSession(sessionId), fields: { ...carry, ...(await accountFields()) } });
  store.clearSnapshots(sessionId);
  store.save(session);
  store.appendMessages(sessionId, messages);
  return { session, messages };
}

/** Render the main menu without changing a legacy, unaccepted session. */
function menuPreview(session: Session, lang: Lang) {
  const preview = engine(lang).runFrom(MAIN_MENU, session);
  return respond({
    sessionId: session.id, messages: preview.messages, awaiting: preview.session.awaiting, canGoBack: false, full: true,
  }, lang);
}

function alreadyAtMenu(session: Session): boolean {
  return session.awaiting?.kind === "buttons" && session.awaiting.flowId === MAIN_MENU.flow && session.awaiting.nodeId === MAIN_MENU.node;
}

/** Verlauf einer bestehenden Session laden (oder eine neue starten). */
export async function GET(request: Request) {
  const lang = langFromCookieHeader(request.headers.get("cookie"));
  const user = await currentUser();
  if (!user) {
    // Never load a private saved chat (even with a stale chat_session cookie).
    // No new chat state is persisted for anonymous preview visits.
    return NextResponse.json({
      sessionId: "", loginRequired: true, termsRequired: true, awaiting: null, canGoBack: false, full: true,
      messages: [{ role: "bot", kind: "choices", text: "", buttons: PREVIEW_TOPICS.map((topic) => ({ label: translate(lang, topic.label) })) }],
    }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const cookie = readCookie(request);
  const saved = cookie ? store.load(cookie) : null;
  const existing = saved?.fields[ACCOUNT_FIELD] === user.email ? saved : null;

  if (!existing) {
    const id = randomUUID();
    const { session, messages } = await startFresh(lang, id);
    return respond({ sessionId: id, messages, awaiting: session.awaiting, canGoBack: false, full: true }, lang);
  }

  if (!termsAccepted(existing)) return menuPreview(existing, lang);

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
  const user = await currentUser();
  if (!user) return NextResponse.json({ loginRequired: true, error: translate(lang, "Bitte melde dich erneut an.") }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  let body: ChatRequest;
  try {
    body = (await request.json()) as ChatRequest;
    if (!body || typeof body !== "object" || Array.isArray(body) || (body.text !== undefined && typeof body.text !== "string")) throw new Error("invalid body");
  } catch {
    return NextResponse.json({ error: "Ungueltiger Request-Body" }, { status: 400 });
  }

  const cookie = readCookie(request);
  const saved = cookie ? store.load(cookie) : null;
  const owned = saved?.fields[ACCOUNT_FIELD] === user.email ? saved : null;
  const sessionId = owned?.id ?? randomUUID();

  if (body.reset || body.clear) {
    const id = randomUUID();
    // Wer die AGB schon akzeptiert hat, wird beim Neustart nicht erneut gefragt.
    const previous = owned;
    const accepted = termsAccepted(previous);
    if (body.clear && owned) store.deleteSession(sessionId);
    const { session, messages } = await startFresh(lang, id, accepted ? { [AGB_FIELD]: true } : {});
    return respond({ sessionId: id, messages, awaiting: session.awaiting, canGoBack: false, full: true }, lang);
  }

  let current = owned;
  if (!current) {
    const { session, messages } = await startFresh(lang, sessionId);
    return respond({ sessionId, messages, awaiting: session.awaiting, canGoBack: false, full: true }, lang);
  }

  // A visible menu is only a preview until consent is explicitly confirmed.
  // Button indexes and keywords cannot advance an unaccepted chat or invoke
  // external actions. In particular the first menu button is NOT acceptance.
  const wasUnaccepted = !termsAccepted(current);
  if (wasUnaccepted) {
    if (body.acceptTerms !== true) return menuPreview(current, lang);
    if (request.headers.get("sec-fetch-site") === "cross-site" || !(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
      return NextResponse.json({ error: "Ungueltiger Request-Body" }, { status: 400 });
    }
    const onMenu = alreadyAtMenu(current);
    const accepted = acceptTerms(current);
    const menu = engine(lang).runFrom(MAIN_MENU, accepted);
    current = menu.session;
    store.save(current);
    // Existing pre-change sessions keep their records; append the menu once.
    if (!onMenu) store.appendMessages(sessionId, menu.messages);
  }
  if (body.acceptTerms === true && typeof body.buttonIndex !== "number" && !body.text && !body.back) {
    return respond({ sessionId, messages: store.history(sessionId), awaiting: current.awaiting, canGoBack: store.hasSnapshot(sessionId), full: true }, lang);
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
    // Going back is not a withdrawal of the already explicitly given consent.
    const restored = withAccount(termsAccepted(current) ? acceptTerms(previous.session) : previous.session, await accountFields());
    if (restored.awaiting?.flowId === AGB_FLOW && termsAccepted(restored)) {
      const menu = engine(lang).runFrom(MAIN_MENU, restored);
      store.save(menu.session);
      store.appendMessages(sessionId, menu.messages);
      return respond({ sessionId, messages: store.history(sessionId), awaiting: menu.session.awaiting, canGoBack: store.hasSnapshot(sessionId), full: true }, lang);
    }
    store.save(restored);
    return respond({
      sessionId,
      messages: store.history(sessionId),
      awaiting: restored.awaiting,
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
    const accepted = termsAccepted(current);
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
  try { return match ? decodeURIComponent(match[1]) : null; } catch { return null; }
}
