import type { ReactNode } from "react";

// Pills, badges and chips (product spec §3.15), plus the studio's bracketed mono label.

export type SideKind = "A" | "B" | "base" | "tie";
const SIDE: Record<SideKind, string> = {
  A: "bg-a-soft text-a ring-a/25",
  B: "bg-b-soft text-b ring-b/25",
  base: "bg-surface-muted text-muted-fg ring-border",
  tie: "bg-surface-muted text-muted-fg ring-border",
};

/** Identity badge for skill A, skill B, the no-skill baseline, or a tie. */
export function SideBadge({ kind, children, className = "" }: { kind: SideKind; children?: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center gap-1 rounded-sm px-1.5 font-mono text-[11px] font-semibold leading-none ring-1 ring-inset ${SIDE[kind]} ${className}`}>
      {children ?? (kind === "base" ? "none" : kind)}
    </span>
  );
}

/** A small filled square in the side's colour, for dense inline use. */
export function SideDot({ kind, className = "" }: { kind: "A" | "B"; className?: string }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-[2px] ${kind === "A" ? "bg-a-line" : "bg-b-line"} ${className}`} />;
}

export type ToneKind = "good" | "bad" | "neutral" | "warn" | "accent";
const TONE: Record<ToneKind, string> = {
  good: "bg-good-soft text-good",
  bad: "bg-bad-soft text-bad",
  warn: "bg-warn-soft text-warn",
  neutral: "bg-surface-muted text-muted-fg",
  accent: "bg-accent text-on-accent",
};

/** Status: tone text on a tone surface. */
export function ToneBadge({ tone, children, className = "" }: { tone: ToneKind; children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE[tone]} ${className}`}>{children}</span>;
}

/** Counts and attributes. */
export function MetaChip({ children, className = "", title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-fg ${className}`}>
      {children}
    </span>
  );
}

/** Studio-style bracketed uppercase mono label, e.g. [ 12 TESTS ]. */
export function MonoLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`caption-mono text-muted-fg ${className}`}>{children}</span>;
}

/** Numbered index chip (studio IndexTable). */
export function IndexChip({ n, className = "" }: { n: number | string; className?: string }) {
  return <span className={`inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-xs bg-primary px-1 font-mono text-[11px] font-semibold tabular-nums text-on-primary ${className}`}>{typeof n === "number" ? String(n).padStart(2, "0") : n}</span>;
}
