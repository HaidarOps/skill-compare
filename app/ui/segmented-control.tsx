"use client";

import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { springSnappy } from "./motion";

// SegmentedControl (product spec §3.22): 1px border, 1px inner padding, radius 8px; the selected
// segment gets a surface-muted fill that slides between options on springSnappy.
export function SegmentedControl<T extends string>({ value, onChange, options, label, className = "" }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; label: string; className?: string }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex max-w-full flex-wrap rounded-md border border-border bg-surface p-px ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`relative inline-flex h-7 items-center gap-1.5 rounded-[7px] px-2.5 text-[13px] font-medium transition-colors duration-150 ${on ? "text-fg" : "text-muted-fg hover:text-fg"}`}
          >
            {on && <motion.span layoutId={`${id}-pill`} className="absolute inset-0 rounded-[7px] bg-surface-muted" transition={springSnappy} />}
            <span className="relative">{o.label}</span>
            {o.count != null && <span className="relative font-mono text-[11px] tabular-nums text-muted-fg">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
