"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { Spinner } from "./button";
import { Check, Cross } from "./icons";
import { springSnappy, springSoft, STAGGER } from "./motion";

// Live progress stepper. Combines product spec motions: successPop (spinner → check, scale .6 → 1),
// progressUnderline (4px bar scaleX 0 → 1, 550ms ease-out-strong), progressIndeterminate while a
// step runs, and labelSwap for the changing detail line. Reduced motion: final states, static bar.
export type StepStatus = "pending" | "running" | "done" | "error";

export function StatusIcon({ status, size = "md" }: { status: StepStatus; size?: "sm" | "md" }) {
  const box = size === "sm" ? "size-4" : "size-6";
  return (
    <span className={`relative inline-flex ${box} shrink-0 items-center justify-center rounded-full`} aria-label={status} role="img">
      <AnimatePresence mode="popLayout" initial={false}>
        {status === "done" ? (
          <motion.span key="done" className={`absolute inset-0 flex items-center justify-center rounded-full bg-accent text-on-accent`} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={springSnappy}>
            <Check width={size === "sm" ? 10 : 14} height={size === "sm" ? 10 : 14} strokeWidth={2.2} />
          </motion.span>
        ) : status === "error" ? (
          <motion.span key="error" className="absolute inset-0 flex items-center justify-center rounded-full bg-bad text-bg" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={springSnappy}>
            <Cross width={size === "sm" ? 10 : 14} height={size === "sm" ? 10 : 14} strokeWidth={2.2} />
          </motion.span>
        ) : status === "running" ? (
          <motion.span key="run" className="absolute inset-0 flex items-center justify-center text-fg" exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <Spinner className={size === "sm" ? "size-3" : "size-4"} />
          </motion.span>
        ) : (
          <motion.span key="pending" className="absolute inset-0 rounded-full border border-dashed border-border-strong" exit={{ opacity: 0 }} />
        )}
      </AnimatePresence>
    </span>
  );
}

export function ProgressBar({ value, className = "", label }: { value: number; className?: string; label?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} className={`h-1 overflow-hidden rounded-sm bg-border ${className}`}>
      <div className="h-full origin-left rounded-sm bg-accent-strong transition-transform duration-[550ms] ease-out-strong" style={{ transform: `scaleX(${Math.max(0, Math.min(1, value))})` }} />
    </div>
  );
}

export function Stepper({ steps }: { steps: { label: string; status: StepStatus; detail?: string; extra?: ReactNode }[] }) {
  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <motion.li key={s.label} className="relative flex gap-4 pb-6 last:pb-0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ ...springSoft, delay: i * STAGGER }}>
          {i < steps.length - 1 && <span aria-hidden className={`absolute left-3 top-7 -bottom-0 w-px -translate-x-1/2 transition-colors duration-300 ${s.status === "done" ? "bg-accent-strong" : "bg-border"}`} />}
          <StatusIcon status={s.status} />
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className={`text-[15px] font-medium transition-colors duration-200 ${s.status === "pending" ? "text-muted-fg" : "text-fg"}`}>
                <span className="mr-2 font-mono text-xs tabular-nums text-muted-fg">{String(i + 1).padStart(2, "0")}</span>
                {s.label}
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                {s.detail && (
                  <motion.span key={s.detail} className="text-sm tabular-nums text-muted-fg" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={springSnappy}>
                    {s.detail}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            {s.status === "running" && (
              <div className="mt-2 h-0.5 overflow-hidden rounded-sm bg-border" aria-hidden>
                <div className="h-full w-1/3 bg-accent-strong animate-indeterminate motion-reduce:w-1/2 motion-reduce:animate-none" />
              </div>
            )}
            {s.extra}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
