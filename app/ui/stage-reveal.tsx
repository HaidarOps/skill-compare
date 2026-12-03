"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { springSoft } from "./motion";

// demoStageReveal (product spec §4) used as the verdict reveal: clip-path opens from a sliver
// in the middle to the full card on springSoft, while an accent cover fades away (300ms, 80ms
// delay). Reduced motion: rendered open with no overlay.
export function StageReveal({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const reduce = useReducedMotion();
  if (reduce) return <div className={`relative ${className}`} aria-label={label}>{children}</div>;
  return (
    <div ref={ref} aria-label={label} className={className}>
    <motion.div
      className="relative"
      initial={{ clipPath: "inset(46% 46% 46% 46% round 18px)" }}
      animate={inView ? { clipPath: "inset(0% 0% 0% 0% round 18px)" } : undefined}
      transition={springSoft}
    >
      {children}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl bg-accent" initial={{ opacity: 1 }} animate={inView ? { opacity: 0 } : undefined} transition={{ duration: 0.3, delay: 0.08 }} />
    </motion.div>
    </div>
  );
}
