"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { BoardData } from "@/lib/flow/board";
import type { Node } from "@/lib/flow/types";
import ThemeToggle from "../ThemeToggle";
import FlowCanvas from "./FlowCanvas";
import NodeEditor from "./NodeEditor";
import { TYPE_LABEL, allLinks, linkKind, orphans, searchText, summary } from "./flowUtils";

const ZOOMS = [0.4, 0.55, 0.7, 0.85, 1, 1.15];

/**
 * Prozessboard: zeigt die Chat-Flows wie im ManyChat-Builder als Karten mit
 * Verbindungen, inklusive Texten, Buttons und Links, und lässt sie bearbeiten.
 */
export default function FlowBoard({ initial }: { initial: BoardData }) {
  const [data, setData] = useState(initial);
  const welcome = data.flows.find((f) => f.trigger?.isWelcome) ?? data.flows[0];
  const [flowId, setFlowId] = useState(welcome.id);
  const [selected, setSelected] = useState<string | null>(null);
  const [zoomIndex, setZoomIndex] = useState(3);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"flows" | "links">("flows");
  const [focus, setFocus] = useState<{ nodeId: string; tick: number } | null>(null);
  const dirty = useRef(false);

  const flow = data.flows.find((f) => f.id === flowId) ?? welcome;
  const node = selected ? flow.nodes.find((n) => n.id === selected) : undefined;
  const original = node ? data.originals.find((f) => f.id === flow.id)?.nodes.find((n) => n.id === node.id) : undefined;
  const override = node ? data.overrides.find((o) => o.flowId === flow.id && o.nodeId === node.id) : undefined;

  const changed = useMemo(() => new Set(data.overrides.filter((o) => o.flowId === flow.id).map((o) => o.nodeId)), [data.overrides, flow.id]);
  const changedCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of data.overrides) counts.set(o.flowId, (counts.get(o.flowId) ?? 0) + 1);
    return counts;
  }, [data.overrides]);
  const orphaned = useMemo(() => orphans(data.flows), [data.flows]);

  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return [];
    const list: { flowId: string; flowName: string; node: Node }[] = [];
    for (const f of data.flows) for (const n of f.nodes) if (searchText(n).includes(q)) list.push({ flowId: f.id, flowName: f.name, node: n });
    return list;
  }, [data.flows, q]);
  const matches = useMemo(() => (q ? new Set(results.filter((r) => r.flowId === flow.id).map((r) => r.node.id)) : null), [q, results, flow.id]);
  const links = useMemo(() => allLinks(data.flows), [data.flows]);

  function confirmLeave(): boolean {
    if (!dirty.current) return true;
    if (!window.confirm("Ungespeicherte Änderungen verwerfen?")) return false;
    dirty.current = false;
    return true;
  }

  function select(nodeId: string | null) {
    if (nodeId === selected || !confirmLeave()) return;
    setSelected(nodeId);
  }

  function jump(toFlow: string, nodeId: string) {
    if (!confirmLeave()) return;
    setFlowId(toFlow);
    setSelected(nodeId);
    setFocus((prev) => ({ nodeId, tick: (prev?.tick ?? 0) + 1 }));
  }

  async function send(method: "PUT" | "DELETE", body?: Node): Promise<string | null> {
    if (!node) return null;
    try {
      const res = await fetch(`/api/admin/flows/${encodeURIComponent(flow.id)}/${encodeURIComponent(node.id)}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) return json.error ?? "Speichern fehlgeschlagen.";
      dirty.current = false;
      setData(json as BoardData);
      return null;
    } catch {
      return "Keine Verbindung zum Server.";
    }
  }

  const zoom = ZOOMS[zoomIndex];

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex items-center gap-3 border-b border-line bg-surface/85 px-4 py-2.5 backdrop-blur-md">
        <Link
          href="/"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-[13px] font-bold text-accent-fg shadow-[var(--shadow-sm)]"
          aria-label="Zurück zum Chat"
        >
          L+
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-ink">Prozessboard</h1>
          <p className="truncate text-xs text-muted">
            {flow.name} · {flow.nodes.length} Schritte
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-line bg-surface px-1 py-0.5">
          <ZoomButton label="Verkleinern" onClick={() => setZoomIndex((i) => Math.max(0, i - 1))} disabled={zoomIndex === 0}>
            −
          </ZoomButton>
          <span className="w-11 text-center text-xs tabular-nums text-muted">{Math.round(zoom * 100)} %</span>
          <ZoomButton label="Vergrößern" onClick={() => setZoomIndex((i) => Math.min(ZOOMS.length - 1, i + 1))} disabled={zoomIndex === ZOOMS.length - 1}>
            +
          </ZoomButton>
        </div>
        <ThemeToggle />
        <Link href="/" className="hidden text-sm font-medium text-accent hover:text-accent-hover sm:inline">
          Zum Chat
        </Link>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="hidden w-72 shrink-0 flex-col border-r border-line bg-surface md:flex">
          <div className="border-b border-line p-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Text, Button oder URL suchen…"
              className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            {!q && (
              <div className="mt-2 flex gap-1 text-xs">
                <TabButton active={tab === "flows"} onClick={() => setTab("flows")}>
                  Flows
                </TabButton>
                <TabButton active={tab === "links"} onClick={() => setTab("links")}>
                  Alle Links ({links.length})
                </TabButton>
              </div>
            )}
          </div>

          <div className="scroll-slim flex-1 overflow-y-auto p-2">
            {q ? (
              <>
                <p className="px-2 pb-2 text-xs text-muted">{results.length} Treffer</p>
                {results.map((r) => (
                  <SideItem key={`${r.flowId}/${r.node.id}`} active={r.flowId === flow.id && r.node.id === selected} onClick={() => jump(r.flowId, r.node.id)}>
                    <span className="block truncate text-[13px] text-ink">{summary(r.node)}</span>
                    <span className="block truncate text-[11px] text-faint">
                      {TYPE_LABEL[r.node.type]} · {r.flowName}
                    </span>
                  </SideItem>
                ))}
              </>
            ) : tab === "flows" ? (
              data.flows.map((f) => (
                <SideItem
                  key={f.id}
                  active={f.id === flow.id}
                  onClick={() => {
                    if (f.id === flow.id || !confirmLeave()) return;
                    setFlowId(f.id);
                    setSelected(null);
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span className="flex-1 truncate text-[13px] font-medium text-ink">{f.name}</span>
                    {changedCount.get(f.id) ? (
                      <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {changedCount.get(f.id)}
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-[11px] text-faint">
                    {f.nodes.length} Schritte
                    {f.trigger?.isWelcome ? " · Begrüßung" : f.trigger?.isDefault ? " · Standardantwort" : ""}
                    {f.trigger?.keywords?.length ? ` · Stichwort: ${f.trigger.keywords.join(", ")}` : ""}
                  </span>
                </SideItem>
              ))
            ) : (
              links.map((l, i) => (
                <SideItem key={i} active={l.flowId === flow.id && l.nodeId === selected} onClick={() => jump(l.flowId, l.nodeId)}>
                  <span className="block truncate text-[13px] text-ink">{l.label}</span>
                  <span
                    className={`block truncate text-[11px] ${linkKind(l.url) === "telegram" ? "text-amber-600 dark:text-amber-400" : "text-faint"}`}
                    title={l.url}
                  >
                    {l.url}
                  </span>
                </SideItem>
              ))
            )}
          </div>

          <div className="border-t border-line px-3 py-2 text-[11px] leading-snug text-faint">
            Klick auf eine Karte zum Bearbeiten. Fläche mit gedrückter Maus verschieben. ↩ markiert Sprünge zurück, ↪ Sprünge in einen anderen Flow.
          </div>
        </nav>

        <main className="relative min-w-0 flex-1">
          <FlowCanvas
            flow={flow}
            flows={data.flows}
            zoom={zoom}
            selected={selected}
            matches={matches}
            changed={changed}
            orphaned={orphaned}
            focus={focus}
            onSelect={select}
            onJump={jump}
          />
        </main>

        {node && (
          <div className="fixed inset-0 z-20 sm:static sm:z-auto">
            <NodeEditor
              key={`${flow.id}/${node.id}/${override?.updatedAt ?? "orig"}`}
              flow={flow}
              flows={data.flows}
              node={node}
              original={original}
              override={override}
              onClose={() => select(null)}
              onSave={(n) => send("PUT", n)}
              onReset={() => send("DELETE")}
              onDirty={(d) => (dirty.current = d)}
              onJump={jump}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function SideItem({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`mb-0.5 block w-full rounded-lg px-2.5 py-2 text-left transition ${active ? "bg-accent-soft" : "hover:bg-surface-2"}`}
    >
      {children}
    </button>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-2.5 py-1 transition ${active ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

function ZoomButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-7 w-7 place-items-center rounded-full text-base text-ink hover:bg-surface-2 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
