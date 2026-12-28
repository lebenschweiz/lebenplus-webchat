"use client";

import { useState } from "react";
import type { Button, Flow, Node, Target } from "@/lib/flow/types";
import type { OverrideInfo } from "@/lib/flow/overrides";
import { TYPE_COLOR, TYPE_LABEL, describeAction, describeCondition, summary } from "./flowUtils";

interface Props {
  flow: Flow;
  flows: Flow[];
  node: Node;
  original: Node | undefined;
  override: OverrideInfo | undefined;
  onClose: () => void;
  onSave: (node: Node) => Promise<string | null>;
  onReset: () => Promise<string | null>;
  onDirty: (dirty: boolean) => void;
  onJump: (flowId: string, nodeId: string) => void;
}

const input =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20";
const label = "mb-1 block text-xs font-semibold text-muted";

/** Seitenleiste zum Bearbeiten eines Schritts. */
export default function NodeEditor({ flow, flows, node, original, override, onClose, onSave, onReset, onDirty, onJump }: Props) {
  // Der Elternteil setzt key={node.id + Stand}, damit der Entwurf bei jedem Wechsel neu startet.
  const [draft, setDraft] = useState<Node>(() => structuredClone(node));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(node);

  function update(next: Node) {
    setDraft(next);
    setError(null);
    onDirty(JSON.stringify(next) !== JSON.stringify(node));
  }

  async function save() {
    setBusy(true);
    const message = await onSave(draft);
    setBusy(false);
    setError(message);
  }

  async function reset() {
    if (!window.confirm("Änderungen an diesem Schritt verwerfen und den Stand aus dem Code wiederherstellen?")) return;
    setBusy(true);
    const message = await onReset();
    setBusy(false);
    setError(message);
  }

  return (
    <aside className="flex h-full w-full flex-col border-l border-line bg-surface sm:w-[400px]">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className={`h-2.5 w-2.5 rounded-full ${TYPE_COLOR[node.type]}`} />
        <h2 className="flex-1 text-sm font-semibold text-ink">
          {TYPE_LABEL[node.type]} bearbeiten
          {node.id === flow.entry && <span className="ml-2 text-xs font-normal text-accent">Start von „{flow.name}“</span>}
        </h2>
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-sm text-muted hover:bg-surface-2 hover:text-ink" aria-label="Schließen">
          ✕
        </button>
      </div>

      <div className="scroll-slim flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {override && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            Im Board geändert am {new Date(override.updatedAt).toLocaleString("de-CH")} von {override.updatedBy}.{" "}
            {original && (
              <button type="button" className="underline" onClick={() => setShowOriginal((v) => !v)}>
                {showOriginal ? "Original ausblenden" : "Original anzeigen"}
              </button>
            )}
            {showOriginal && original && (
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-white/60 p-2 font-sans text-[12px] text-ink dark:bg-black/30">
                {originalText(original)}
              </pre>
            )}
          </div>
        )}

        <Fields draft={draft} flow={flow} flows={flows} update={update} onJump={onJump} />

        <p className="break-all text-[11px] text-faint">ID: {node.id}</p>
      </div>

      <div className="border-t border-line px-4 py-3">
        {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={save}
            className="flex-1 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg transition hover:bg-accent-hover disabled:opacity-40"
          >
            {busy ? "Speichert…" : "Speichern"}
          </button>
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={() => update(structuredClone(node))}
            className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink transition hover:border-accent disabled:opacity-40"
          >
            Verwerfen
          </button>
        </div>
        {override && (
          <button type="button" disabled={busy} onClick={reset} className="mt-2 w-full text-center text-xs text-muted hover:text-red-600">
            Auf Original zurücksetzen
          </button>
        )}
        <p className="mt-2 text-[11px] leading-snug text-faint">Gespeichert heißt live: Der Chat nutzt die Änderung sofort für alle.</p>
      </div>
    </aside>
  );
}

function originalText(node: Node): string {
  if (node.type === "message") {
    const buttons = (node.buttons ?? []).map((b) => `▸ ${b.label}${b.url ? ` (${b.url})` : ""}`).join("\n");
    return [node.text, buttons].filter(Boolean).join("\n\n");
  }
  if (node.type === "ask") return node.text;
  if (node.type === "end") return node.text ?? "(kein Text)";
  return summary(node);
}

function Fields({
  draft,
  flow,
  flows,
  update,
  onJump,
}: {
  draft: Node;
  flow: Flow;
  flows: Flow[];
  update: (n: Node) => void;
  onJump: (flowId: string, nodeId: string) => void;
}) {
  const targetPicker = (title: string, value: Target | null | undefined, set: (t: Target | null) => void, hint?: string) => (
    <TargetPicker title={title} hint={hint} value={value} flow={flow} flows={flows} onChange={set} onJump={onJump} self={draft.id} />
  );

  switch (draft.type) {
    case "message":
      return (
        <>
          <div>
            <label className={label} htmlFor="node-text">
              Text
            </label>
            <textarea
              id="node-text"
              className={`${input} min-h-40 resize-y leading-relaxed`}
              value={draft.text}
              onChange={(e) => update({ ...draft, text: e.target.value })}
            />
            <p className="mt-1 text-[11px] text-faint">
              Platzhalter wie <code>{"{{vorname}}"}</code> werden im Chat ersetzt. Links im Text werden automatisch klickbar.
            </p>
          </div>
          <div>
            <label className={label} htmlFor="node-image">
              Bild (optional)
            </label>
            <input
              id="node-image"
              className={input}
              placeholder="https://…/bild.jpg"
              value={draft.image ?? ""}
              onChange={(e) => update({ ...draft, image: e.target.value || undefined })}
            />
          </div>
          <ButtonsEditor
            buttons={draft.buttons ?? []}
            flow={flow}
            flows={flows}
            self={draft.id}
            onJump={onJump}
            onChange={(buttons) => update({ ...draft, buttons: buttons.length ? buttons : undefined })}
          />
          {targetPicker(
            "Danach automatisch weiter zu",
            draft.next,
            (next) => update({ ...draft, next }),
            draft.buttons?.length ? "Bei Buttons wartet der Chat auf eine Auswahl; das gilt nur für Buttons ohne eigenes Ziel." : undefined,
          )}
        </>
      );
    case "ask":
      return (
        <>
          <div>
            <label className={label} htmlFor="node-text">
              Frage
            </label>
            <textarea id="node-text" className={`${input} min-h-28 resize-y`} value={draft.text} onChange={(e) => update({ ...draft, text: e.target.value })} />
          </div>
          <div>
            <label className={label} htmlFor="node-retry">
              Text bei ungültiger Eingabe
            </label>
            <input
              id="node-retry"
              className={input}
              value={draft.retryText ?? ""}
              onChange={(e) => update({ ...draft, retryText: e.target.value || undefined })}
            />
          </div>
          <p className="text-xs text-muted">
            Die Antwort wird im Feld <code>{draft.field}</code> gespeichert{draft.validate ? ` (Prüfung: ${draft.validate})` : ""}.
          </p>
          {targetPicker("Nach der Antwort weiter zu", draft.next, (next) => update({ ...draft, next }))}
        </>
      );
    case "end":
      return (
        <div>
          <label className={label} htmlFor="node-text">
            Abschlusstext (optional)
          </label>
          <textarea
            id="node-text"
            className={`${input} min-h-28 resize-y`}
            value={draft.text ?? ""}
            onChange={(e) => update({ ...draft, text: e.target.value || null })}
          />
        </div>
      );
    case "delay":
      return (
        <>
          <div>
            <label className={label} htmlFor="node-seconds">
              Tipp-Anzeige (Sekunden)
            </label>
            <input
              id="node-seconds"
              type="number"
              min={0}
              max={60}
              className={input}
              value={draft.seconds}
              onChange={(e) => update({ ...draft, seconds: Number(e.target.value) })}
            />
          </div>
          {targetPicker("Danach weiter zu", draft.next, (next) => update({ ...draft, next }))}
        </>
      );
    case "condition":
      return (
        <>
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink">Wenn {describeCondition(draft.if)}</p>
          <p className="text-[11px] text-faint">Die Bedingung selbst steckt in der App-Logik (Login, Abo). Hier lassen sich nur die Ziele ändern.</p>
          {targetPicker("Ja → weiter zu", draft.then, (then) => update({ ...draft, then }))}
          {targetPicker("Nein → weiter zu", draft.else, (otherwise) => update({ ...draft, else: otherwise }))}
        </>
      );
    case "action":
      return (
        <>
          <ul className="list-inside list-disc rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink">
            {draft.actions.length ? draft.actions.map((a, i) => <li key={i}>{describeAction(a)}</li>) : <li>Keine Aktion hinterlegt</li>}
          </ul>
          {targetPicker("Danach weiter zu", draft.next, (next) => update({ ...draft, next }))}
        </>
      );
  }
}

function ButtonsEditor({
  buttons,
  flow,
  flows,
  self,
  onChange,
  onJump,
}: {
  buttons: Button[];
  flow: Flow;
  flows: Flow[];
  self: string;
  onChange: (b: Button[]) => void;
  onJump: (flowId: string, nodeId: string) => void;
}) {
  const set = (i: number, b: Button) => onChange(buttons.map((x, j) => (j === i ? b : x)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= buttons.length) return;
    const next = [...buttons];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <p className={label}>Buttons</p>
      <div className="space-y-3">
        {buttons.map((b, i) => {
          const mode = b.url !== undefined ? "url" : "goto";
          return (
            <div key={i} className="rounded-xl border border-line bg-surface-2 p-3">
              <div className="mb-2 flex items-center gap-1">
                <input
                  className={`${input} flex-1 font-medium`}
                  value={b.label}
                  aria-label={`Beschriftung Button ${i + 1}`}
                  onChange={(e) => set(i, { ...b, label: e.target.value })}
                />
                <IconButton title="Nach oben" onClick={() => move(i, -1)} disabled={i === 0}>
                  ↑
                </IconButton>
                <IconButton title="Nach unten" onClick={() => move(i, 1)} disabled={i === buttons.length - 1}>
                  ↓
                </IconButton>
                <IconButton title="Button entfernen" onClick={() => onChange(buttons.filter((_, j) => j !== i))}>
                  ✕
                </IconButton>
              </div>
              <div className="mb-2 flex gap-1 text-xs">
                <Toggle active={mode === "url"} onClick={() => set(i, { ...b, url: b.url ?? "", goto: undefined })}>
                  Öffnet Link
                </Toggle>
                <Toggle active={mode === "goto"} onClick={() => set(i, { ...b, url: undefined, goto: b.goto })}>
                  Springt zu Schritt
                </Toggle>
              </div>
              {mode === "url" ? (
                <input
                  className={input}
                  placeholder="https://… oder /tools/…"
                  value={b.url ?? ""}
                  aria-label={`Link Button ${i + 1}`}
                  onChange={(e) => set(i, { ...b, url: e.target.value })}
                />
              ) : (
                <TargetPicker
                  title=""
                  value={b.goto}
                  flow={flow}
                  flows={flows}
                  self={self}
                  onJump={onJump}
                  onChange={(goto) => set(i, { ...b, goto: goto ?? undefined })}
                />
              )}
              {b.actions?.length ? <p className="mt-2 text-[11px] text-faint">Aktion beim Klick: {b.actions.map(describeAction).join(", ")}</p> : null}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => onChange([...buttons, { label: "Neuer Button", url: "" }])}
        className="mt-2 w-full rounded-lg border border-dashed border-line-strong py-2 text-sm text-muted hover:border-accent hover:text-accent"
      >
        + Button hinzufügen
      </button>
    </div>
  );
}

/** Auswahl eines Sprungziels: erst Flow, dann Schritt darin. */
function TargetPicker({
  title,
  hint,
  value,
  flow,
  flows,
  self,
  onChange,
  onJump,
}: {
  title: string;
  hint?: string;
  value: Target | null | undefined;
  flow: Flow;
  flows: Flow[];
  self: string;
  onChange: (t: Target | null) => void;
  onJump: (flowId: string, nodeId: string) => void;
}) {
  const flowId = value?.flow ?? flow.id;
  const target = flows.find((f) => f.id === flowId) ?? flow;
  const nodeId = value?.node ?? "";
  const sameFlow = flowId === flow.id;

  return (
    <div>
      {title && <p className={label}>{title}</p>}
      <div className="flex flex-col gap-1.5">
        <select
          className={input}
          value={value ? flowId : "__none"}
          onChange={(e) => {
            const id = e.target.value;
            if (id === "__none") return onChange(null);
            if (id === flow.id) return onChange({ node: flow.entry });
            onChange({ flow: id });
          }}
        >
          <option value="__none">— kein Ziel —</option>
          {flows.map((f) => (
            <option key={f.id} value={f.id}>
              {f.id === flow.id ? `Dieser Flow (${f.name})` : `Flow: ${f.name}`}
            </option>
          ))}
        </select>
        {value && (
          <select
            className={input}
            value={nodeId}
            onChange={(e) => {
              const node = e.target.value;
              if (sameFlow) onChange({ node: node || target.entry });
              else onChange(node ? { flow: flowId, node } : { flow: flowId });
            }}
          >
            {!sameFlow && <option value="">Anfang des Flows</option>}
            {target.nodes.map((n) => (
              <option key={n.id} value={n.id} disabled={sameFlow && n.id === self}>
                {TYPE_LABEL[n.type]}: {summary(n)}
                {n.id === target.entry ? " (Start)" : ""}
              </option>
            ))}
          </select>
        )}
        {value && (
          <button
            type="button"
            className="w-fit text-xs text-accent hover:underline"
            onClick={() => onJump(flowId, value.node ?? target.entry)}
          >
            Ziel im Board zeigen →
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-[11px] text-faint">{hint}</p>}
    </div>
  );
}

function Toggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-2.5 py-1 transition ${active ? "bg-accent text-accent-fg" : "bg-surface text-muted hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

function IconButton({ title, onClick, disabled, children }: { title: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-sm text-muted hover:bg-surface hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}
