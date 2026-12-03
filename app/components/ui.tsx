"use client";

import { useState, type ReactNode } from "react";
import type { CallLog } from "@/lib/types";
import { SideBadge } from "../ui/badge";

// Dense building blocks for the developer view, on the shared tokens.

export const ARM_STYLE = {
  A: "bg-a-soft text-a",
  B: "bg-b-soft text-b",
  base: "bg-surface-muted text-muted-fg",
  tie: "bg-surface-muted text-muted-fg",
} as const;

export function Badge({ kind, children }: { kind: keyof typeof ARM_STYLE; children?: ReactNode }) {
  return <SideBadge kind={kind}>{children}</SideBadge>;
}

export function Tick({ ok, children }: { ok: boolean | null | undefined; children?: ReactNode }) {
  if (ok === null || ok === undefined) return <span className="text-muted-fg">…</span>;
  return <span className={`font-medium ${ok ? "text-good" : "text-bad"}`}>{children ?? (ok ? "✓" : "✗")}</span>;
}

export const pct = (x: number | null | undefined) => (x === null || x === undefined ? "–" : `${Math.round(x * 100)}%`);
export const num = (x: number | null | undefined, d = 1) => (x === null || x === undefined || Number.isNaN(x) ? "–" : x.toFixed(d));

/** Long text collapsed to a preview, click to expand. */
export function Expandable({ text, max = 160, mono }: { text: string; max?: number; mono?: boolean }) {
  const [open, setOpen] = useState(false);
  const cls = `whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${mono ? "font-mono text-xs" : "text-sm"}`;
  if (text.length <= max) return <div className={cls}>{text}</div>;
  return (
    <div className={cls}>
      {open ? text : `${text.slice(0, max)}…`}{" "}
      <button onClick={() => setOpen(!open)} className="rounded-sm px-0.5 text-xs font-medium text-fg underline decoration-accent-strong decoration-2 underline-offset-2 hover:bg-accent hover:text-on-accent hover:decoration-transparent">
        {open ? "less" : "more"}
      </button>
    </div>
  );
}

export function Pre({ label, text }: { label: string; text: string }) {
  return (
    <details className="group rounded-md border border-border bg-surface">
      <summary className="cursor-pointer select-none px-2 py-1 text-xs text-muted-fg hover:text-fg">{label} · {text.length.toLocaleString()} chars</summary>
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words border-t border-border bg-surface-sunk px-2 py-1.5 font-mono text-xs [overflow-wrap:anywhere]">{text}</pre>
    </details>
  );
}

export function CallList({ calls }: { calls: CallLog[] }) {
  if (!calls.length) return null;
  const fresh = calls.filter((c) => !c.cached);
  const tokens = fresh.reduce((a, c) => a + c.inputTokens + c.outputTokens, 0);
  const cached = calls.length - fresh.length;
  return (
    <details className="mt-4 rounded-lg border border-border bg-surface">
      <summary className="cursor-pointer select-none px-3 py-2 text-sm text-muted-fg hover:text-fg">
        API calls ({calls.length}{cached ? `, ${cached} from cache` : ""}) · {tokens.toLocaleString()} tokens. Click to see every prompt and response.
      </summary>
      <div className="space-y-1.5 border-t border-border p-3">
        {calls.map((c) => (
          <details key={c.id} className={`rounded-md border ${c.error ? "border-bad/40" : "border-border"}`}>
            <summary className="cursor-pointer select-none px-2 py-1 text-xs">
              <span className={`font-medium ${c.error ? "text-bad" : ""}`}>#{c.id} {c.label}</span>
              <span className="font-mono text-muted-fg"> · {c.model} · {c.inputTokens}→{c.outputTokens} tok · {(c.ms / 1000).toFixed(1)}s</span>
              {c.cached && <span className="ml-1.5 rounded-sm bg-accent px-1 font-medium text-on-accent">cached</span>}
              {c.stopReason === "max_tokens" && <span className="ml-1.5 rounded-sm bg-warn-soft px-1 text-warn">cut off</span>}
            </summary>
            <div className="space-y-1 border-t border-border p-2">
              {c.error && <p className="text-xs text-bad">{c.error}</p>}
              {c.system && <Pre label="System prompt" text={c.system} />}
              <Pre label="User prompt" text={c.prompt} />
              <Pre label="Response" text={c.output} />
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-surface-muted/60">
          <tr className="border-b border-border text-left">
            {head.map((h, i) => (
              <th key={i} className="caption-mono whitespace-nowrap px-2 py-1.5 font-medium text-muted-fg">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`px-2 py-1.5 align-top ${className}`}>{children}</td>;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2">
      <div className="text-xs text-muted-fg">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-fg">{sub}</div>}
    </div>
  );
}
