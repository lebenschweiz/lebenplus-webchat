"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Flow, Node } from "@/lib/flow/types";
import {
  TYPE_COLOR,
  TYPE_LABEL,
  describeAction,
  describeCondition,
  layout,
  linkKind,
  ports,
  resolve,
  summary,
} from "./flowUtils";

interface Edge {
  id: string;
  from: string;
  to: string;
  d: string;
}

interface Props {
  flow: Flow;
  flows: Flow[];
  zoom: number;
  selected: string | null;
  matches: Set<string> | null;
  changed: Set<string>;
  orphaned: Set<string>;
  /** Wird erhöht, um einen Schritt in die Mitte zu scrollen. */
  focus: { nodeId: string; tick: number } | null;
  onSelect: (nodeId: string | null) => void;
  onJump: (flowId: string, nodeId: string) => void;
}

/**
 * Die eigentliche Board-Fläche: Schritte als Karten in Spalten (Schrittweite
 * ab Start), Verbindungen als SVG-Kurven von jedem Ausgang zum Ziel.
 */
export default function FlowCanvas({ flow, flows, zoom, selected, matches, changed, orphaned, focus, onSelect, onJump }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Leere "Ende"-Schritte ohne Zulauf sind Reste aus dem ManyChat-Export und nur Rauschen.
  const columns = useMemo(
    () =>
      layout(flow, flows)
        .map((col) => col.filter((n) => !(n.type === "end" && !n.text && orphaned.has(`${flow.id}/${n.id}`))))
        .filter((col) => col.length),
    [flow, flows, orphaned],
  );
  const depth = useMemo(() => {
    const map = new Map<string, number>();
    columns.forEach((col, i) => col.forEach((n) => map.set(n.id, i)));
    return map;
  }, [columns]);

  // Linien aus den tatsächlichen Positionen messen — Karten sind unterschiedlich hoch.
  const measure = useCallback(() => {
    const root = inner.current;
    if (!root) return;
    const box = root.getBoundingClientRect();
    const at = (r: DOMRect) => ({
      x: (r.left - box.left) / zoom,
      y: (r.top - box.top) / zoom,
      w: r.width / zoom,
      h: r.height / zoom,
    });
    const cards = new Map<string, ReturnType<typeof at>>();
    root.querySelectorAll<HTMLElement>("[data-node]").forEach((el) => cards.set(el.dataset.node!, at(el.getBoundingClientRect())));

    const next: Edge[] = [];
    root.querySelectorAll<HTMLElement>("[data-port]").forEach((el) => {
      const target = cards.get(el.dataset.target!);
      if (!target) return;
      const p = at(el.getBoundingClientRect());
      const x1 = p.x + p.w / 2;
      const y1 = p.y + p.h / 2;
      const x2 = target.x - 4;
      const y2 = target.y + 22;
      // Nur Vorwärts-Linien: Rücksprünge zeigt die Karte als ↩-Verweis.
      const c = Math.max(40, (x2 - x1) / 2);
      const d = `M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`;
      next.push({ id: el.dataset.port!, from: el.dataset.from!, to: el.dataset.target!, d });
    });

    setEdges((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    setSize((prev) =>
      prev.w === root.offsetWidth && prev.h === root.offsetHeight ? prev : { w: root.offsetWidth, h: root.offsetHeight },
    );
  }, [zoom]);

  useLayoutEffect(measure, [measure, columns, flow]);

  useEffect(() => {
    const root = inner.current;
    if (!root) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(root);
    return () => observer.disconnect();
  }, [measure]);

  // Beim Flowwechsel nach links oben.
  useEffect(() => {
    scroller.current?.scrollTo({ left: 0, top: 0 });
  }, [flow.id]);

  useEffect(() => {
    if (!focus) return;
    const el = inner.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(focus.nodeId)}"]`);
    el?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  }, [focus]);

  // Fläche mit gedrückter Maus verschieben.
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("[data-node], button, a")) return;
    const el = scroller.current!;
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
    el.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    scroller.current!.scrollLeft = d.left - dx;
    scroller.current!.scrollTop = d.top - dy;
  }
  function onPointerUp() {
    if (drag.current && !drag.current.moved) onSelect(null);
    drag.current = null;
  }

  const active = (edge: Edge) => selected && (edge.from === selected || edge.to === selected);

  return (
    <div
      ref={scroller}
      className="scroll-slim relative h-full cursor-grab overflow-auto bg-bg active:cursor-grabbing"
      style={{
        backgroundImage: "radial-gradient(var(--border-strong) 1px, transparent 1px)",
        backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <div style={{ width: size.w * zoom, height: size.h * zoom }}>
        <div ref={inner} className="relative inline-flex items-start gap-24 p-10" style={{ transform: `scale(${zoom})`, transformOrigin: "0 0" }}>
          <svg className="pointer-events-none absolute inset-0 overflow-visible" width={size.w} height={size.h} aria-hidden>
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--border-strong)" />
              </marker>
              <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
              </marker>
            </defs>
            {edges.map((edge) => (
              <path
                key={edge.id}
                d={edge.d}
                fill="none"
                stroke={active(edge) ? "var(--accent)" : "var(--border-strong)"}
                strokeWidth={active(edge) ? 2.5 : 1.6}
                opacity={selected && !active(edge) ? 0.45 : 1}
                markerEnd={`url(#${active(edge) ? "arrow-active" : "arrow"})`}
              />
            ))}
          </svg>

          {columns.map((column, i) => (
            <div key={i} className="relative flex w-[290px] shrink-0 flex-col gap-8">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{i === 0 ? "Start" : `Schritt ${i + 1}`}</p>
              {column.map((node) => (
                <Card
                  key={node.id}
                  node={node}
                  flow={flow}
                  flows={flows}
                  isEntry={node.id === flow.entry}
                  selected={node.id === selected}
                  dimmed={matches ? !matches.has(node.id) : false}
                  highlighted={matches?.has(node.id) ?? false}
                  changed={changed.has(node.id)}
                  orphan={orphaned.has(`${flow.id}/${node.id}`)}
                  depth={depth}
                  onSelect={() => onSelect(node.id)}
                  onJump={onJump}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Card({
  node,
  flow,
  flows,
  isEntry,
  selected,
  dimmed,
  highlighted,
  changed,
  orphan,
  depth,
  onSelect,
  onJump,
}: {
  node: Node;
  flow: Flow;
  flows: Flow[];
  isEntry: boolean;
  selected: boolean;
  dimmed: boolean;
  highlighted: boolean;
  changed: boolean;
  orphan: boolean;
  depth: Map<string, number>;
  onSelect: () => void;
  onJump: (flowId: string, nodeId: string) => void;
}) {
  const ring = selected
    ? "border-accent ring-2 ring-accent/40"
    : highlighted
      ? "border-amber-400 ring-2 ring-amber-300/60"
      : "border-line hover:border-line-strong";

  return (
    <div
      data-node={node.id}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect())}
      className={`relative cursor-pointer rounded-xl border bg-surface text-left shadow-[var(--shadow-sm)] transition ${ring} ${dimmed ? "opacity-35" : ""}`}
    >
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${TYPE_COLOR[node.type]}`} />
        <span className="text-xs font-semibold text-ink">{TYPE_LABEL[node.type]}</span>
        <span className="flex-1" />
        {isEntry && <Badge tone="accent">Start</Badge>}
        {changed && <Badge tone="amber">geändert</Badge>}
        {orphan && !isEntry && <Badge tone="muted">kein Zulauf</Badge>}
      </div>

      <div className="px-3 py-2.5 text-[13px] leading-snug text-ink">
        <Body node={node} />
      </div>

      <Ports node={node} flow={flow} flows={flows} depth={depth} onJump={onJump} />
    </div>
  );
}

function Body({ node }: { node: Node }) {
  switch (node.type) {
    case "message":
      return (
        <>
          {node.text ? <ClampedText text={node.text} /> : <p className="italic text-faint">(kein Text)</p>}
          {node.image && <p className="mt-1.5 truncate text-xs text-muted">🖼 {node.image}</p>}
        </>
      );
    case "ask":
      return (
        <>
          <ClampedText text={node.text} />
          <p className="mt-1.5 text-xs text-muted">
            Antwort → Feld <code className="rounded bg-surface-2 px-1">{node.field}</code>
            {node.validate && node.validate !== "text" ? ` (${node.validate})` : ""}
          </p>
        </>
      );
    case "condition":
      return <p className="text-muted">Wenn {describeCondition(node.if)}</p>;
    case "action":
      return node.actions.length ? (
        <ul className="list-inside list-disc text-muted">
          {node.actions.map((a, i) => (
            <li key={i}>{describeAction(a)}</li>
          ))}
        </ul>
      ) : (
        <p className="italic text-faint">Keine Aktion hinterlegt</p>
      );
    case "delay":
      return <p className="text-muted">Tipp-Anzeige für {node.seconds} Sekunden</p>;
    case "end":
      return node.text ? <ClampedText text={node.text} /> : <p className="italic text-faint">Gespräch endet hier</p>;
  }
}

function ClampedText({ text }: { text: string }) {
  return <p className="line-clamp-[8] whitespace-pre-wrap break-words">{text}</p>;
}

function Ports({
  node,
  flow,
  flows,
  depth,
  onJump,
}: {
  node: Node;
  flow: Flow;
  flows: Flow[];
  depth: Map<string, number>;
  onJump: (flowId: string, nodeId: string) => void;
}) {
  const list = ports(node);
  if (!list.length) return null;
  return (
    <ul className="border-t border-line">
      {list.map((port) => {
        const to = resolve(port.target, flow.id, flows);
        const external = to && to.flowId !== flow.id ? flows.find((f) => f.id === to.flowId) : null;
        const targetNode = external?.nodes.find((n) => n.id === to?.nodeId);
        const isButton = port.kind === "button";
        // Sprünge zurück (z. B. "zurück zum Hauptmenü") als Verweis statt als Linie quer übers Board.
        const backNode =
          to && !external && (depth.get(to.nodeId) ?? Infinity) <= (depth.get(node.id) ?? 0)
            ? flow.nodes.find((n) => n.id === to.nodeId)
            : undefined;
        return (
          <li key={port.key} className="relative flex min-h-9 flex-col justify-center gap-0.5 border-b border-line px-3 py-1.5 last:border-b-0">
            <span
              className={`truncate text-[13px] ${
                isButton
                  ? "font-medium text-accent"
                  : port.kind === "then"
                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                    : port.kind === "else"
                      ? "font-medium text-rose-600 dark:text-rose-400"
                      : "text-muted"
              }`}
            >
              {isButton ? `▸ ${port.label}` : port.label}
            </span>
            {port.url && (
              <a
                href={port.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className={`truncate text-[11px] underline-offset-2 hover:underline ${
                  linkKind(port.url) === "telegram" ? "text-amber-600 dark:text-amber-400" : "text-muted"
                }`}
                title={port.url}
              >
                🔗 {port.url}
              </a>
            )}
            {external && to && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJump(to.flowId, to.nodeId);
                }}
                className="w-fit max-w-full truncate rounded-md bg-surface-2 px-1.5 py-0.5 text-left text-[11px] text-muted hover:text-accent"
                title="Zu diesem Flow springen"
              >
                ↪ {external.name}
                {targetNode && to.nodeId !== external.entry ? ` · ${summary(targetNode)}` : ""}
              </button>
            )}
            {backNode && to && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJump(flow.id, to.nodeId);
                }}
                className="w-fit max-w-full truncate rounded-md bg-surface-2 px-1.5 py-0.5 text-left text-[11px] text-muted hover:text-accent"
                title="Zu diesem Schritt springen"
              >
                ↩ {to.nodeId === flow.entry ? "Start" : summary(backNode)}
              </button>
            )}
            {port.target && !to && <span className="text-[11px] text-rose-600">Ziel fehlt</span>}
            {to && !external && !backNode && (
              <span
                data-port={`${node.id}:${port.key}`}
                data-from={node.id}
                data-target={to.nodeId}
                className="absolute -right-[5px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-surface bg-line-strong"
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Badge({ tone, children }: { tone: "accent" | "amber" | "muted"; children: React.ReactNode }) {
  const styles = {
    accent: "bg-accent-soft text-accent",
    amber: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    muted: "bg-surface-2 text-faint",
  }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles}`}>{children}</span>;
}
