"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { OutMessage } from "@/lib/flow/types";
import type { ChatTurn, InlineAssistantAccess, AssistantError } from "@/lib/assistant/messages";
import type { Reference } from "@/lib/assistant/knowledge";
import { MAX_QUESTION_LENGTH } from "@/lib/assistant/config";
import { assistantHistory } from "@/lib/assistant/history";
import { assistantErrors } from "@/lib/assistant/errors";
import { DOSSIER_UPLOAD_URL, isDossierUploadUrl } from "@/lib/flow/dossier";
import RichText from "./RichText";
import TopicBanner from "./TopicBanner";
import { topicBannerForImage } from "@/lib/flow/topic-banners";
import { ArrowDown, ArrowLeft, Close, ExternalLink, Home, Paperclip, Refresh, Send, Trash, User, Users } from "./icons";
import { BrandMark, Wordmark } from "./Brand";
import ThemeToggle from "./ThemeToggle";
import PerspectiveBooking from "./PerspectiveBooking";
import { useT } from "./LangProvider";
import { TERMS_URL, PRIVACY_URL } from "@/lib/legal";
import { PREVIEW_TOPICS } from "@/lib/preview";

type Awaiting = null | { kind: "buttons" | "text"; flowId?: string; nodeId?: string };
type Choices = Extract<OutMessage, { kind: "choices" }>;
// KI turns exist only in this component's memory. They never enter flow storage.
type DisplayMessage = OutMessage & { inlineAI?: boolean; aiSources?: Reference[]; aiIncomplete?: boolean };

interface ChatResponse {
  sessionId: string;
  messages: OutMessage[];
  awaiting?: Awaiting;
  canGoBack?: boolean;
  /** true = kompletter Verlauf statt nur der Ergänzung. */
  full?: boolean;
  inlineAssistant?: InlineAssistantAccess;
  termsRequired?: boolean;
  loginRequired?: boolean;
  error?: string;
}

type PendingTerms =
  | { kind: "request"; body: Record<string, unknown>; optimistic?: OutMessage }
  | { kind: "link"; href: string };

/** Der Delay-Node der Engine kommt als System-Notice durch. */
function typingSeconds(message: OutMessage): number | null {
  if (message.role !== "system" || !message.text.startsWith("__typing:")) return null;
  const seconds = Number(message.text.slice("__typing:".length));
  return Number.isFinite(seconds) ? Math.min(seconds, 5) : null;
}

/** Lesedauer simulieren, damit Antworten nicht schlagartig erscheinen. */
function thinkingTime(message: OutMessage): number {
  if (message.role !== "bot") return 0;
  const length = ("text" in message ? message.text : "").length;
  return Math.min(300 + length * 8, 1100);
}

/** Was der Header über das Konto wissen muss; null = nicht angemeldet. */
export interface ChatAccount {
  email: string;
  premium: boolean;
}

export default function Chat({ account }: { account: ChatAccount | null }) {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [awaiting, setAwaiting] = useState<Awaiting>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  // Scroll position is not render state: entering the near-bottom zone must
  // never trigger a new automatic scroll (or the last choices become unreachable).
  const followLatest = useRef(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [termsRequired, setTermsRequired] = useState(true);
  const [pendingTerms, setPendingTerms] = useState<PendingTerms | null>(null);
  const [aiConsent, setAiConsent] = useState(false);
  const [pendingAi, setPendingAi] = useState<string | null>(null);
  const aiHistory = useRef<ChatTurn[]>([]);
  const requestLock = useRef(false);
  const t = useT();

  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    const area = scrollRef.current;
    if (area) area.scrollTop = area.scrollHeight;
  }, []);

  // Safari / installed web apps may keep the layout viewport full-height
  // while the on-screen keyboard shrinks or pans the *visual* viewport.
  // Size only the chat shell to what is actually visible. The guest page
  // stays a normal document, with no nested scroll container or fixed height.
  useEffect(() => {
    const shell = viewportRef.current;
    if (!shell) return;
    const viewport = window.visualViewport;
    const update = () => {
      if (viewport && viewport.scale === 1) {
        shell.style.setProperty("--lp-chat-height", viewport.height + "px");
        shell.style.setProperty("--lp-chat-top", viewport.offsetTop + "px");
        shell.dataset.compact = String(viewport.height < 530);
      } else {
        shell.style.removeProperty("--lp-chat-height");
        shell.style.removeProperty("--lp-chat-top");
        delete shell.dataset.compact;
      }
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  /** Spielt neue Nachrichten nacheinander ab, inkl. Tipp-Indikator. */
  const play = useCallback(async (incoming: OutMessage[]) => {
    for (const message of incoming) {
      const explicit = typingSeconds(message);
      if (explicit !== null) {
        setTyping(true);
        await new Promise((r) => setTimeout(r, explicit * 1000));
        setTyping(false);
        continue;
      }
      const pause = thinkingTime(message);
      if (pause) {
        setTyping(true);
        await new Promise((r) => setTimeout(r, pause));
        setTyping(false);
      }
      setMessages((prev) => [...prev, message]);
    }
  }, []);

  const runInlineAssistant = useCallback(async (question: string) => {
    if (question.length > MAX_QUESTION_LENGTH) {
      setError(t(assistantErrors.invalid));
      setDraft(question);
      return;
    }
    const userMessage: DisplayMessage = { role: "user", kind: "text", text: question, inlineAI: true };
    setBusy(true);
    setTyping(true);
    setError(null);
    setMessages((prev) => [...prev, userMessage]);
    try {
      const response = await fetch("/api/assistent", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: assistantHistory(aiHistory.current), consent: true }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string") {
        const key = data.error as AssistantError;
        throw new Error(Object.hasOwn(assistantErrors, key) ? assistantErrors[key] : assistantErrors.provider);
      }
      const answer: DisplayMessage = { role: "bot", kind: "text", text: data.answer, inlineAI: true,
        aiSources: Array.isArray(data.sources) ? data.sources : [], aiIncomplete: data.incomplete === true };
      aiHistory.current = [...aiHistory.current, { role: "user", text: question }, { role: "assistant", text: data.answer }].slice(-6) as ChatTurn[];
      setMessages((prev) => [...prev, answer]);
    } catch (error) {
      const message = error instanceof Error && Object.values(assistantErrors).includes(error.message)
        ? error.message : assistantErrors.provider;
      setError(t(message));
      setMessages((prev) => prev.filter((m) => m !== userMessage));
      setDraft(question);
    } finally {
      setTyping(false);
      setBusy(false);
    }
  }, [t]);

  const send = useCallback(
    async (body: Record<string, unknown>, optimistic?: OutMessage) => {
      if (requestLock.current) return false;
      requestLock.current = true;
      setBusy(true);
      setError(null);
      const previousAwaiting = awaiting;
      setAwaiting(null);
      if (optimistic) setMessages((prev) => [...prev, optimistic]);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await response.json()) as ChatResponse;
        if (response.status === 401 || data.loginRequired) {
          window.location.assign("/login");
          return false;
        }
        if (!response.ok) throw new Error(t(data.error ?? "Unbekannter Fehler"));
        setTermsRequired(data.termsRequired !== false);

        // A reset/expired session may require consent again; never redirect
        // or send an AI request based on a stale accepted UI state.
        if (data.termsRequired && (body.acceptTerms === true || typeof body.text === "string" || typeof body.buttonIndex === "number")) {
          setMessages(data.messages.filter((m) => typingSeconds(m) === null));
          setAwaiting(data.awaiting ?? null);
          setCanGoBack(Boolean(data.canGoBack));
          if (typeof body.text === "string") setDraft(body.text);
          // A menu index can be stale after session expiry; ask the user to
          // pick again instead of replaying it against a different menu.
          if (body.acceptTerms !== true && typeof body.text === "string") {
            setPendingTerms({ kind: "request", body, optimistic });
          }
          return false;
        }

        if (data.inlineAssistant) {
          // The server did not advance or persist the flow. Restore its menu choices.
          if (optimistic) setMessages((prev) => prev.filter((m) => m !== optimistic));
          setAwaiting(data.awaiting ?? null);
          setCanGoBack(Boolean(data.canGoBack));
          const question = typeof body.text === "string" ? body.text.trim() : "";
          if (data.inlineAssistant !== "ready") {
            setError(t(assistantErrors[data.inlineAssistant]));
            setDraft(question);
          } else if (!question || question.length > MAX_QUESTION_LENGTH) {
            setError(t(assistantErrors.invalid));
            setDraft(question);
          } else if (!aiConsent) {
            setPendingAi(question);
          } else {
            await runInlineAssistant(question);
          }
          return true;
        }
        if (data.full) {
          aiHistory.current = [];
          setAiConsent(false);
          setMessages(data.messages.filter((m) => typingSeconds(m) === null));
        } else {
          // Die Antwort enthält die Nutzernachricht bereits — beim optimistischen
          // Rendern darf sie nicht doppelt erscheinen.
          await play(optimistic ? data.messages.filter((m) => m.role !== "user") : data.messages);
        }
        setAwaiting(data.awaiting ?? null);
        setCanGoBack(Boolean(data.canGoBack));
        return true;
      } catch (e) {
        setError(e instanceof Error ? t(e.message) : t("Verbindung fehlgeschlagen"));
        if (optimistic) setMessages((prev) => prev.filter((m) => m !== optimistic));
        setAwaiting(previousAwaiting);
        return false;
      } finally {
        requestLock.current = false;
        setBusy(false);
      }
    },
    [aiConsent, awaiting, play, runInlineAssistant, t],
  );

  // Verlauf beim Laden wiederherstellen.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/chat");
        const data = (await response.json()) as ChatResponse;
        if (cancelled) return;
        if (response.status === 401 || data.loginRequired) {
          window.location.assign("/login");
          return;
        }
        if (!response.ok) throw new Error("Chat konnte nicht geladen werden.");
        aiHistory.current = [];
        setAiConsent(false);
        setMessages(data.messages.filter((m) => typingSeconds(m) === null));
        setTermsRequired(data.termsRequired !== false);
        setAwaiting(data.awaiting ?? null);
        setCanGoBack(Boolean(data.canGoBack));
        const url = new URL(window.location.href);
        const requested = PREVIEW_TOPICS.find((topic) => topic.id === url.searchParams.get("start"));
        if (requested) {
          url.searchParams.delete("start");
          window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
          if (data.awaiting?.flowId === "tg_welcome" && data.awaiting.nodeId === "e3782805-c16a-4fbc-844b-0fe61078a0c3") {
            const menu = data.messages.findLast((m) => m.kind === "choices") as Choices | undefined;
            const index = menu?.buttons.findIndex((button) => !button.url && (requested.localized as readonly string[]).includes(button.label)) ?? -1;
            if (index >= 0 && menu && data.termsRequired) {
              setPendingTerms({ kind: "request", body: { buttonIndex: index }, optimistic: { role: "user", kind: "text", text: menu.buttons[index].label } });
            }
            // Returning members with existing consent can simply select their
            // topic in the restored menu; no automatic replay of old actions.
          }
        }
      } catch {
        if (!cancelled) setError(t("Chat konnte nicht geladen werden."));
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  // Move to new content only when it arrives, never in response to scrolling.
  // When the latest response has choices, show its beginning once so it can
  // be read top-to-bottom. A manual scroll then stays exactly where it was.
  useEffect(() => {
    const area = scrollRef.current;
    if (!followLatest.current || !area) return;
    if (area.scrollHeight - area.scrollTop - area.clientHeight < 2 && !typing) return;
    const topics = area.querySelector("#topics");
    if (topics) {
      const previous = topics.previousElementSibling;
      const bubble = (previous?.id === "perspective-booking" ? previous.previousElementSibling : previous) || topics;
      area.scrollTop += bubble.getBoundingClientRect().top - area.getBoundingClientRect().top - 14;
    } else {
      scrollToBottom();
    }
  }, [messages, typing, awaiting, scrollToBottom]);

  function onScroll() {
    const area = scrollRef.current;
    if (area) followLatest.current = area.scrollHeight - area.scrollTop - area.clientHeight < 60;
  }

  const choices = useMemo(() => {
    const last = messages.findLast((m) => !m.inlineAI);
    return awaiting?.kind === "buttons" && last?.kind === "choices" ? (last as Choices) : null;
  }, [messages, awaiting]);

  function requestAction(body: Record<string, unknown>, optimistic?: OutMessage) {
    if (busy || !loaded || pendingTerms || pendingAi || requestLock.current) return;
    if (termsRequired) setPendingTerms({ kind: "request", body, optimistic });
    else void send(body, optimistic);
  }

  function guardedLink(event: React.MouseEvent<HTMLAnchorElement>, href: string) {
    // Public read-only instructions and the two legal documents need no gate.
    if (href === "/anleitung" || href === "/login" || href === TERMS_URL || href === PRIVACY_URL) return;
    if (!loaded || pendingTerms || pendingAi || busy || termsRequired) {
      event.preventDefault();
      if (loaded && !pendingTerms && !pendingAi && !busy && termsRequired) setPendingTerms({ kind: "link", href });
    }
  }

  function cancelTerms() {
    if (pendingTerms?.kind === "request" && typeof pendingTerms.body.text === "string") setDraft(pendingTerms.body.text);
    setPendingTerms(null);
  }

  async function confirmTerms() {
    if (!pendingTerms || requestLock.current) return;
    const action = pendingTerms;
    setPendingTerms(null);
    if (action.kind === "link") {
      if (await send({ acceptTerms: true })) window.location.assign(action.href);
    } else {
      const ok = await send({ ...action.body, acceptTerms: true }, action.optimistic);
      if (!ok && typeof action.body.text === "string") setDraft(action.body.text);
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy || pendingTerms || pendingAi || requestLock.current) return;
    setDraft("");
    followLatest.current = true;
    requestAction({ text, inlineAssistant: true }, { role: "user", kind: "text", text });
  }

  function choose(index: number, button: { label: string; url?: string }) {
    if (busy) return;
    followLatest.current = true;
    // Link-Buttons öffnen nur ihr Ziel: kein Server-Roundtrip, keine neue
    // Nachricht. Die Auswahl bleibt dadurch unverändert stehen, statt die
    // vorherige Bot-Nachricht ein zweites Mal auszugeben.
    if (button.url) return;
    requestAction({ buttonIndex: index }, { role: "user", kind: "text", text: button.label });
  }

  const status = busy || typing ? t("schreibt …") : t("LebenPlus Community");
  const navBusy = busy || !loaded || pendingTerms !== null || pendingAi !== null;

  return (
    <div ref={viewportRef} className="atlas lp-chat-viewport lp-photo lp-photo-see flex flex-col bg-bg">
      <Header
        status={status}
        active={busy || typing}
        busy={navBusy}
        account={account}
        onNavigate={guardedLink}
        onReset={() => {
          followLatest.current = true;
          void send({ reset: true });
        }}
        onClear={() => setConfirmClear(true)}
      />

      <nav id="journey">
        <button id="goBack" disabled={navBusy || !canGoBack} onClick={()=>{followLatest.current = true;void send({back:true})}}><ArrowLeft/>{t("Zurück")}</button>
        <button disabled={navBusy} onClick={()=>{followLatest.current = true;requestAction({text:"Hauptmenü"},{role:"user",kind:"text",text:t("Hauptmenü")})}}><Home/>{t("Hauptmenü")}</button>
        <button onClick={()=>{followLatest.current = true;scrollToBottom()}}><ArrowDown/>{t("Antworten")}</button>
      </nav>
      {pendingTerms && <TermsConsent onCancel={cancelTerms} onConfirm={() => void confirmTerms()} />}
      {pendingAi !== null && (
        <InlineConsent
          onCancel={() => {
            setDraft(pendingAi);
            setPendingAi(null);
          }}
          onConfirm={async () => {
            if (requestLock.current) return;
            requestLock.current = true;
            const question = pendingAi;
            setPendingAi(null);
            setAiConsent(true);
            followLatest.current = true;
            try { await runInlineAssistant(question); }
            finally { requestLock.current = false; }
          }}
        />
      )}

      {confirmClear && (
        <ConfirmClear
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            setConfirmClear(false);
            followLatest.current = true;
            void send({ clear: true });
          }}
        />
      )}

      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="dialogue scroll-slim relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-1 px-4 py-6 sm:px-6">
          {!loaded && <Skeleton />}

          {messages.map((message, index) => {
            if (message.role === "system") return null;
            const previous = messages[index - 1];
            const startsRun = !previous || previous.role !== message.role;
            return (
              <Bubble
                key={index}
                message={message}
                startsRun={startsRun}
                onImage={setLightbox}
              />
            );
          })}

          {typing && <TypingBubble />}
          {choices && awaiting?.flowId === "tg_welcome" && awaiting.nodeId === "e3782805-c16a-4fbc-844b-0fe61078a0c3" && (
            <div id="perspective-booking" className="mt-4 min-[621px]:ml-9"><PerspectiveBooking /></div>
          )}
        {choices && (
          <div id="topics">
            {choices.buttons.map((button, index) => {
              // Die Datei-Aktion steht direkt unter der zugehörigen Chat-Nachricht.
              // Andere Buttons behalten ihren ursprünglichen Index für die Engine.
              if (isDossierUploadUrl(button.url)) return null;
              const shared = [
                "animate-pop inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-medium transition",
                navBusy ? "pointer-events-none opacity-50" : "",
              ];
              const delay = { animationDelay: `${Math.min(index * 35, 350)}ms` };

              // Externe Ziele sind echte Links: Popup-Blocker, Mittelklick und
              // "Link kopieren" funktionieren damit wie erwartet. Eigene Seiten
              // (Login, Konto) oeffnen im selben Tab, der Verlauf bleibt ja erhalten.
              const internal = button.url?.startsWith("/");
              return button.url ? (
                <a
                  key={index}
                  href={normaliseUrl(button.url)}
                  target={internal ? undefined : "_blank"}
                  rel={internal ? undefined : "noopener noreferrer"}
                  onClick={(event) => { guardedLink(event, normaliseUrl(button.url!)); if (!event.defaultPrevented) choose(index, button); }}
                  style={delay}
                  className={[
                    ...shared,
                    "border border-line-strong bg-surface text-ink hover:border-accent hover:text-accent",
                  ].join(" ")}
                >
                  <TopicIcon name={button.label}/><span>{button.label}</span>
                  {!internal && <ExternalLink />}
                </a>
              ) : (
                <button
                  key={index}
                  type="button"
                  disabled={navBusy}
                  onClick={() => choose(index, button)}
                  style={delay}
                  className={[
                    ...shared,
                    "bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg",
                  ].join(" ")}
                >
                  <TopicIcon name={button.label}/><span>{button.label}</span>
                </button>
              );
            })}
          </div>
        )}

          <div className="h-2" />
        </div>
      </div>

      <Composer
        draft={draft}
        setDraft={setDraft}
        onSubmit={submit}
        busy={navBusy}
        onNavigate={guardedLink}
        aiConsent={aiConsent}
        onDisableAi={() => { setAiConsent(false); aiHistory.current = []; }}
        awaitingText={awaiting?.kind === "text"}
        error={error}
        inputRef={inputRef}
      />

      {lightbox && <Lightbox src={lightbox} onClose={() => setLightbox(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Header */

function Header({
  status,
  active,
  busy,
  account,
  onReset,
  onClear,
  onNavigate,
}: {
  status: string;
  active: boolean;
  busy: boolean;
  account: ChatAccount | null;
  onReset: () => void;
  onClear: () => void;
  onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const t = useT();
  return (
    <header className="z-10 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
        <Logo />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-ink">
            <span className="lp-klassisch-only">Lebenplus</span>
            <Wordmark height={14} className="lp-community-only my-1" />
          </h1>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted">
            {active && <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />}
            {status}
          </p>
        </div>

        <IconButton label={t("Gespräch neu starten")} onClick={onReset} disabled={busy}>
          <Refresh />
        </IconButton>
        <IconButton label={t("Chat-Verlauf löschen")} onClick={onClear} disabled={busy}>
          <Trash />
        </IconButton>
        <Link
          href="/gruppen"
          onClick={(event) => onNavigate(event, "/gruppen")}
          title={t("Chatgruppen")}
          aria-label={t("Chatgruppen")}
          className="grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
        >
          <Users />
        </Link>
        {/* Auf schmalen Handys fehlt im Chat-Kopf der Platz; dort sitzt der Darstellungs-Knopf auf Login-, Konto- und Gruppenseite. */}
        <ThemeToggle className="relative hidden sm:block" />
        <AccountLink account={account} onNavigate={onNavigate} />
      </div>
    </header>
  );
}

/** Anmelden bzw. Konto — normale Navigation, der Chatverlauf bleibt erhalten. */
function AccountLink({ account, onNavigate }: { account: ChatAccount | null; onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, href: string) => void }) {
  const t = useT();
  if (!account) {
    return (
      <a
        href="/login"
        onClick={(event) => onNavigate(event, "/login")}
        className="ml-1 rounded-full bg-accent px-3.5 py-1.5 text-[13px] font-semibold text-accent-fg transition hover:bg-accent-hover"
      >
        {t("Anmelden")}
      </a>
    );
  }
  const label = account.premium ? `${t("Konto (Premium)")}: ${account.email}` : `${t("Konto")}: ${account.email}`;
  return (
    <a
      href="/konto"
      onClick={(event) => onNavigate(event, "/konto")}
      title={label}
      aria-label={label}
      className="relative grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
    >
      <User />
      {account.premium && (
        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-surface" />
      )}
    </a>
  );
}

function Logo() {
  return <BrandMark size={36} />;
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid h-9 w-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink disabled:pointer-events-none disabled:opacity-35"
    >
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------- Nachricht */

function Bubble({
  message,
  startsRun,
  onImage,
}: {
  message: DisplayMessage;
  startsRun: boolean;
  onImage: (src: string) => void;
}) {
  const t = useT();
  const isUser = message.role === "user";
  const text = "text" in message ? message.text : "";
  const image = "image" in message ? message.image : undefined;
  const topicBanner = topicBannerForImage(image);
  const upload = message.kind === "choices" ? message.buttons.find((button) => isDossierUploadUrl(button.url)) : undefined;

  return (
    <div
      className={`animate-msg flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"} ${
        startsRun ? "mt-3" : "mt-0.5"
      }`}
    >
      {!isUser && (
        <div className="w-7 shrink-0">
          {startsRun && (
            <BrandMark size={28} round />
          )}
        </div>
      )}

      <div
        className={[
          "max-w-[85%] px-4 py-2.5 text-[15px] leading-relaxed sm:max-w-[78%]",
          topicBanner ? "w-full min-w-0" : "",
          isUser
            ? "rounded-2xl rounded-br-md bg-bubble-user text-bubble-user-text shadow-[var(--shadow-sm)]"
            : "rounded-2xl rounded-bl-md border border-line bg-bubble-bot text-bubble-bot-text shadow-[var(--shadow-sm)]",
        ].join(" ")}
      >
        {topicBanner ? (
          <div className={text ? "mb-2" : ""}><TopicBanner id={topicBanner} /></div>
        ) : image && (
          <button
            type="button"
            onClick={() => onImage(image)}
            className="mb-2 block w-full overflow-hidden rounded-xl border border-line/60 transition hover:opacity-95"
            aria-label={t("Bild vergrößern")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" loading="lazy" className="block max-h-28 w-full object-contain" />
          </button>
        )}
        {message.inlineAI && !isUser && <p className="mb-1 text-xs font-semibold text-muted">{t("KI-Antwort")}</p>}
        {text && (message.inlineAI
          ? <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{text}</p>
          : <RichText text={text} inverted={isUser} />)}
        {message.aiIncomplete && <p className="mt-2 text-xs text-muted">{t("Die Antwort wurde gekürzt. Du kannst eine gezielte Folgefrage stellen.")}</p>}
        {!!message.aiSources?.length && (
          <div className="mt-3 border-t border-line pt-3">
            <p className="mb-2 text-xs font-semibold text-muted">{t("Passende Quellen und Tools zum Nachprüfen")}</p>
            <div className="flex flex-wrap gap-1.5">{message.aiSources.map((ref) => (
              <a key={ref.url} href={ref.url} target={ref.type === "official" || ref.type === "service" ? "_blank" : undefined}
                rel="noopener noreferrer" className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-accent hover:border-accent">{ref.title} ↗</a>
            ))}</div>
          </div>
        )}
        {upload && (
          <a
            href={DOSSIER_UPLOAD_URL}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-3 text-center text-sm font-semibold text-accent-fg transition hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Paperclip />
            {upload.label}
          </a>
        )}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="animate-fade mt-3 flex items-end gap-2">
      <BrandMark size={28} round />
      <div className="flex gap-1.5 rounded-2xl rounded-bl-md border border-line bg-bubble-bot px-4 py-3.5 shadow-[var(--shadow-sm)]">
        {[0, 180, 360].map((delay) => (
          <span
            key={delay}
            style={{ animationDelay: `${delay}ms` }}
            className="animate-dot h-1.5 w-1.5 rounded-full bg-faint"
          />
        ))}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3 py-4">
      {[64, 40, 72].map((width, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="h-7 w-7 shrink-0 rounded-full bg-surface-2" />
          <div
            className="h-10 animate-pulse rounded-2xl rounded-bl-md bg-surface-2"
            style={{ width: `${width}%` }}
          />
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- Composer */

function Composer({
  draft,
  setDraft,
  onSubmit,
  busy,
  onNavigate,
  aiConsent,
  onDisableAi,
  awaitingText,
  error,
  inputRef,
}: {
  draft: string;
  setDraft: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  busy: boolean;
  onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
  aiConsent: boolean;
  onDisableAi: () => void;
  awaitingText: boolean;
  error: string | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const t = useT();
  return (
    <div className="compose relative z-10 border-t border-line bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto w-full max-w-2xl px-4 sm:px-6">
        {error && (
          <p className="animate-fade mt-3 rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-700 dark:bg-red-950/60 dark:text-red-300">
            {error}
          </p>
        )}

        {aiConsent && (
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
            <span>{t("KI für freie Fragen aktiv")}</span>
            <button type="button" disabled={busy} onClick={onDisableAi} className="text-accent underline disabled:opacity-40">{t("KI deaktivieren")}</button>
          </div>
        )}
        <form onSubmit={onSubmit} className="flex items-center gap-2 py-3">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={busy}
            placeholder={awaitingText ? t("Nachricht schreiben …") : t("Frage stellen …")}
            aria-label={awaitingText ? t("Nachricht schreiben …") : t("Frage stellen …")}
            enterKeyHint="send"
            className="min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-4 py-2.5 text-[15px] text-ink placeholder:text-faint transition focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label={t("Senden")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-accent-fg transition hover:bg-accent-hover disabled:opacity-35"
          >
            <Send />
          </button>
        </form>
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-2 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">{t("AGB")}</a>
            <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">{t("Datenschutz")}</a>
          </div>
          <Link href="/assistent" onClick={(event) => onNavigate(event, "/assistent")} className="inline-flex items-center gap-1.5 rounded font-medium hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
            <span aria-hidden="true">✦</span>{t("KI-Assistent")}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------- Einmalige AGB-Zustimmung */

function TermsConsent({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="terms-title" aria-describedby="terms-desc"
      onCancel={(event) => { event.preventDefault(); onCancel(); }}
      className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md max-h-[calc(100%_-_2rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-ink shadow-[var(--shadow-lg)] backdrop:bg-black/60 sm:p-6">
      <h2 id="terms-title" className="text-lg font-semibold tracking-tight">{t("Einmalige Zustimmung")}</h2>
      <p id="terms-desc" className="mt-3 text-sm leading-relaxed text-muted">{t("Damit du den Chat und die Funktionen nutzen kannst, bestätige bitte einmal unsere AGB und Datenschutzbestimmungen. Du kannst das Hauptmenü vorher in Ruhe ansehen.")}</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-accent">
        <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="underline">{t("AGB ansehen")}</a>
        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="underline">{t("Datenschutz ansehen")}</a>
      </div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
        <button type="button" autoFocus onClick={onCancel} className="flex-1 rounded-full border border-line-strong px-4 py-2.5 text-sm font-medium text-ink">{t("Abbrechen")}</button>
        <button type="button" onClick={onConfirm} className="flex-1 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg">{t("Ich akzeptiere")}</button>
      </div>
    </dialog>
  );
}

/* --------------------------------------------------- KI-Datenverarbeitung */

function InlineConsent({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const t = useT();
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") onCancel(); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onCancel]);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="inline-ai-title" onClick={onCancel}
      className="animate-fade fixed inset-0 z-50 grid place-items-center bg-black/60 p-6 backdrop-blur-sm">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-lg)]">
        <h2 id="inline-ai-title" className="text-lg font-semibold tracking-tight text-ink">{t("Freie Frage mit der KI beantworten")}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t("Deine freie Frage und bis zu sechs frühere KI-Nachrichten werden an OpenAI gesendet. Antworten aus Formularen und dem Menü-Chat werden nicht mitgesendet. Der KI-Verlauf wird in dieser App nicht dauerhaft gespeichert. OpenAI kann Daten zur Missbrauchskontrolle vorübergehend speichern. Bitte gib keine vertraulichen oder identifizierenden Angaben ein.")}</p>
        <p className="mt-2 text-xs text-muted">{t("KI-Antworten können Fehler enthalten. Die Quellen werden nicht live abgerufen.")}</p>
        <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-accent underline">{t("Details zur Datenverarbeitung")}</a>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" autoFocus onClick={onCancel} className="flex-1 rounded-full border border-line-strong px-4 py-2.5 text-sm font-medium text-ink">{t("Abbrechen")}</button>
          <button type="button" onClick={onConfirm} className="flex-1 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg">{t("Einverstanden & KI fragen")}</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- Verlauf löschen */

function ConfirmClear({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-title"
      onClick={onCancel}
      className="animate-fade fixed inset-0 z-50 grid place-items-center bg-black/60 p-6 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-lg)]"
      >
        <h2 id="clear-title" className="text-[17px] font-semibold tracking-tight text-ink">
          {t("Chat-Verlauf löschen?")}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {t("Alle Nachrichten in diesem Chat werden endgültig gelöscht. Danach startest du neu im Hauptmenü.")}
        </p>
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-full border border-line-strong px-4 py-2.5 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
          >
            {t("Abbrechen")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            {t("Löschen")}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Lightbox */

function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="animate-fade fixed inset-0 z-50 grid place-items-center bg-black/80 p-6 backdrop-blur-sm"
    >
      <button
        onClick={onClose}
        aria-label={t("Schließen")}
        className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      >
        <Close />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        onClick={(e) => e.stopPropagation()}
        className="max-h-full max-w-full rounded-xl shadow-[var(--shadow-lg)]"
      />
    </div>
  );
}

function normaliseUrl(url: string): string {
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url) || url.startsWith("/")) return url;
  if (/^[\w.+-]+@/.test(url)) return `mailto:${url}`;
  return `https://${url}`;
}


function TopicIcon({name}: {name:string}){const shapes:Record<string,string>={Anleitung:'M3 5Q7 3 12 6Q17 3 21 5V20Q17 18 12 21Q7 18 3 20ZM12 6V21', 'Dein Weg':'M4 18C4 10 18 15 18 7M15 5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M2 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',Bewerbungen:'M5 2H15L20 7V22H5ZM14 3V8H19M9 12H16M9 16H15',Jobs:'M2 7H22V20H2ZM8 7V4H16V7M2 12H22M12 11V14',Wohnungen:'M2 11L12 2L22 11M5 9V21H19V9M10 21V14H14V21',Umzug:'M2 17V5H14V17M14 9H19L22 13V17H2M4 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M16 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',Tools:'M3 6H21M3 18H21M7 3V9M16 15V21M3 12H21M12 9V15',Chatgruppen:'M3 4H21V17H10L4 21V17H3ZM7 9H17M7 13H13',Versicherungen:'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM8 12L11 15L16 9'};return <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={shapes[name]||'M4 6H20M4 12H20M4 18H20'}/></svg>}
