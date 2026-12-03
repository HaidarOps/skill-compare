"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { springSoft, STAGGER } from "./motion";

// Head-to-head bar: A wins | ties | B wins, each segment grows from the left on springSoft
// once in view (progressUnderline / staggerIn). Counts are spelled out for screen readers.
export function WinBar({ wins, size = "md", className = "", names }: { wins: { A: number; B: number; tie: number }; size?: "sm" | "md"; className?: string; names?: { A: string; B: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const total = wins.A + wins.B + wins.tie || 1;
  const segs = [
    { key: "A", n: wins.A, cls: "bg-a-line" },
    { key: "tie", n: wins.tie, cls: "bg-border-strong" },
    { key: "B", n: wins.B, cls: "bg-b-line" },
  ];
  return (
    <div ref={ref} className={className} role="img" aria-label={`${names?.A ?? "A"} won ${wins.A}, ${wins.tie} ties, ${names?.B ?? "B"} won ${wins.B}`}>
      <div className={`flex w-full gap-0.5 overflow-hidden rounded-sm ${size === "sm" ? "h-1.5" : "h-2.5"}`}>
        {segs.map((s, i) =>
          s.n > 0 ? (
            <motion.div key={s.key} className={`h-full origin-left rounded-[2px] ${s.cls}`} style={{ width: `${(s.n / total) * 100}%` }} initial={{ scaleX: 0 }} animate={inView ? { scaleX: 1 } : undefined} transition={{ ...springSoft, delay: 0.15 + i * STAGGER * 2 }} />
          ) : null,
        )}
      </div>
    </div>
  );
}
