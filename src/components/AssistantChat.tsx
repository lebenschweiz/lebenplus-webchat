"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "./Brand";
import { ArrowLeft, Refresh, Send } from "./icons";
import ThemeToggle from "./ThemeToggle";
import { useT } from "./LangProvider";
import { MAX_QUESTION_LENGTH, MAX_HISTORY_BYTES } from "@/lib/assistant/config";
import type { ChatTurn, AssistantError } from "@/lib/assistant/messages";
import type { Reference } from "@/lib/assistant/knowledge";

type Message = ChatTurn & { sources?: Reference[]; incomplete?: boolean };
const quickQuestions = [
  "Was muss ich beim Umzug in die Schweiz beachten?",
  "Welche Aufenthaltsbewilligung brauche ich?",
  "Wie finde ich eine Wohnung?",
  "Wie funktioniert die Krankenkasse?",
];
const errors: Record<AssistantError, string> = {
  login: "Bitte melde dich erneut an.",
  premium: "Der KI-Assistent ist für Premium-Mitglieder verfügbar.",
  unavailable: "Der KI-Assistent ist noch nicht aktiviert.",
  invalid: "Bitte formuliere eine kurze Frage und versuche es erneut.",
  rate: "Du hast gerade zu viele Fragen gestellt. Warte kurz oder versuche es später erneut.",
  budget: "Das monatliche KI-Budget ist ausgeschöpft. Im nächsten Monat geht es weiter.",
  provider: "Der KI-Assistent ist gerade nicht erreichbar. Bitte versuche es später erneut.",
  provider_quota: "Das OpenAI-API-Kontingent ist aufgebraucht oder noch nicht freigeschaltet. Das LebenPlus-Team prüft den Zugang.",
  provider_model: "Das KI-Modell ist für dieses OpenAI-Projekt aktuell nicht verfügbar.",
  provider_auth: "Der Zugang zum KI-Dienst muss vom LebenPlus-Team überprüft werden.",
  provider_rate: "Der KI-Dienst ist gerade ausgelastet. Bitte versuche es später erneut.",
  provider_request: "Die KI-Anfrage wurde vom Anbieter abgelehnt. Das LebenPlus-Team prüft die Verbindung.",
  provider_empty: "Die KI hat keine vollständige Antwort erzeugt. Versuche eine kürzere Frage.",
};

export default function AssistantChat({ enabled }: { enabled: boolean }) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const scroll = useRef<HTMLElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length || busy || error) bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    else scroll.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [messages, busy, error]);

  async function send(question: string) {
    const text = question.trim();
    if (!text || text.length > MAX_QUESTION_LENGTH || lock.current || !consent || !enabled) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const previous = messages;
    setMessages((m) => [...m, { role: "user", text }]);
    setDraft("");
    try {
      const history: ChatTurn[] = [];
      let total = 0;
      for (const turn of previous.slice(-6).reverse()) {
        const text = turn.text.slice(0, 1800);
        total += new TextEncoder().encode(text).length;
        if (total > MAX_HISTORY_BYTES) break;
        history.unshift({ role: turn.role, text });
      }
      const response = await fetch("/api/assistent", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, history, consent: true }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string") {
        throw new Error(errors[data.error as AssistantError] ?? errors.provider);
      }
      setMessages((m) => [...m, { role: "assistant", text: data.answer, sources: data.sources, incomplete: data.incomplete }]);
    } catch (err) {
      setError(t(err instanceof Error && Object.values(errors).includes(err.message) ? err.message : errors.provider));
      setMessages(previous);
      setDraft(text);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="lp-photo lp-photo-see flex h-dvh flex-col bg-bg">
      <header className="z-10 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/" aria-label={t("Zurück zum Chat")} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2"><ArrowLeft /></Link>
          <BrandMark size={36} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold text-ink">{t("KI-Assistent")}</h1>
            <p className="truncate text-xs text-muted">LebenPlus · OpenAI</p>
          </div>
          <button type="button" disabled={busy} title={t("Neuer KI-Chat")} aria-label={t("Neuer KI-Chat")} onClick={() => { setMessages([]); setDraft(""); setError(""); }} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-35"><Refresh /></button>
          <ThemeToggle />
        </div>
      </header>
      <main ref={scroll} className="scroll-slim min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-6 sm:px-6">
          {messages.length === 0 && (
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-sm)]">
              <div className="mb-4 flex items-center gap-3"><BrandMark size={40} round /><span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-ink">{t("KI · Beta")}</span></div>
              <h2 className="text-xl font-semibold tracking-tight text-ink">{t("Dein persönlicher Schweiz-Assistent")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("Frag mich zu Einwanderung, Arbeit, Wohnung, Versicherungen, Steuern und dem Leben in der Schweiz.")}</p>
              <p className="mt-3 text-xs leading-relaxed text-muted">{t("KI-Antworten können Fehler enthalten. Die Quellen wurden redaktionell geprüft, werden aber nicht live abgerufen. Individuelle Entscheidungen bitte mit der zuständigen Stelle klären.")}</p>
              {!enabled ? <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm text-muted">{t(errors.unavailable)}</p> : (
                <>
                  <div className="mt-4 rounded-xl border border-line bg-surface-2 p-3 text-xs leading-relaxed text-muted">
                    <p>{t("Deine Frage und bis zu sechs vorherige Chatnachrichten werden zur Antwort an OpenAI gesendet. Die App speichert diesen Chat nicht dauerhaft. OpenAI kann Daten zur Missbrauchskontrolle vorübergehend speichern. Bitte keine Namen, Ausweisnummern, Gesundheitsdaten oder andere vertrauliche Angaben eingeben.")}</p>
                    <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-accent underline">{t("Details zur Datenverarbeitung")}</a>
                    <label className="mt-3 flex cursor-pointer items-start gap-2 text-ink"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-accent" />{t("Ich möchte den KI-Chat nutzen und bin mit der beschriebenen Verarbeitung einverstanden.")}</label>
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {quickQuestions.map((q) => (
                      <button key={q} type="button" disabled={!consent || busy} onClick={() => void send(t(q))} className="rounded-xl border border-line px-3 py-3 text-left text-sm font-medium text-ink transition hover:border-accent disabled:opacity-45">{t(q)}</button>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}
          {messages.map((m, index) => (
            <div key={index} className={"flex items-end gap-2 " + (m.role === "user" ? "justify-end" : "justify-start")}>
              {m.role === "assistant" && <div className="shrink-0"><BrandMark size={28} round /></div>}
              <div className={"max-w-[90%] min-w-0 rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-[var(--shadow-sm)] " + (m.role === "user" ? "rounded-br-md bg-bubble-user text-bubble-user-text" : "rounded-bl-md border border-line bg-bubble-bot text-bubble-bot-text")}>
                {m.role === "assistant" && <div className="mb-1 text-xs font-semibold text-muted">{t("KI-Antwort")}</div>}
                <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{m.text}</p>
                {m.incomplete && <p className="mt-2 text-xs text-muted">{t("Die Antwort wurde gekürzt. Du kannst eine gezielte Folgefrage stellen.")}</p>}
                {!!m.sources?.length && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="mb-2 text-xs font-semibold tracking-wide text-muted">{t("Passende Quellen und Tools zum Nachprüfen")}</p>
                    <div className="flex flex-wrap gap-1.5">{m.sources.map((ref) => (
                      <a key={ref.url} href={ref.url} target={ref.type === "official" ? "_blank" : undefined} rel="noopener noreferrer" className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-accent hover:border-accent">{ref.title} ↗</a>
                    ))}</div>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted" role="status">{t("KI-Assistent antwortet …")}</p>}
          {error && <p role="alert" className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">{error}</p>}
          <div ref={bottom} />
        </div>
      </main>
      <footer className="border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <form onSubmit={(e) => { e.preventDefault(); void send(draft); }} className="mx-auto flex max-w-2xl items-end gap-2 px-4 py-3 sm:px-6">
          <textarea rows={1} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_QUESTION_LENGTH} disabled={!consent || !enabled || busy} placeholder={t("Deine Frage zur Schweiz …")} aria-label={t("Deine Frage zur Schweiz …")} className="min-h-11 max-h-32 flex-1 resize-y rounded-2xl border border-line bg-bg px-4 py-2.5 text-base text-ink outline-none placeholder:text-faint focus:border-accent disabled:opacity-50" />
          <button type="submit" aria-label={t("Senden")} disabled={!draft.trim() || busy || !enabled || !consent} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-accent-fg hover:bg-accent-hover disabled:opacity-40"><Send /></button>
        </form>
        <p className="px-4 pb-2 text-center text-[11px] text-faint">{t("KI-Informationen ersetzen keine persönliche Beratung.")}</p>
      </footer>
    </div>
  );
}
