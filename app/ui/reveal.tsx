"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { createContext, useContext, useRef, type ReactNode } from "react";
import { springSoft, STAGGER } from "./motion";

// revealUp + staggerIn (product spec §4): opacity 0 → 1, y 16 → 0, scale .97 → 1 on springSoft,
// 0.05s × index, triggered once when 40% (configurable) of the group is in view.
// Reduced motion: shown instantly.

const GroupCtx = createContext<{ inView: boolean; reduce: boolean } | null>(null);

export function Stagger({ children, className = "", amount = 0.15, as = "div" }: { children: ReactNode; className?: string; amount?: number; as?: "div" | "ul" | "ol" | "section" }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount });
  const reduce = !!useReducedMotion();
  const Tag = as as "div";
  return (
    <GroupCtx.Provider value={{ inView, reduce }}>
      <Tag ref={ref} className={className}>
        {children}
      </Tag>
    </GroupCtx.Provider>
  );
}

const ITEM = { hidden: { opacity: 0, y: 16, scale: 0.97 }, shown: { opacity: 1, y: 0, scale: 1 } };

export function StaggerItem({ children, i, className = "", as = "div", id }: { children: ReactNode; i: number; className?: string; as?: "div" | "li"; id?: string }) {
  const g = useContext(GroupCtx);
  const Tag = motion[as];
  const shown = !g || g.inView;
  if (g?.reduce) {
    const Plain = as;
    return <Plain id={id} className={className}>{children}</Plain>;
  }
  return (
    <Tag
      id={id}
      className={className}
      variants={ITEM}
      initial="hidden"
      animate={shown ? "shown" : "hidden"}
      transition={{ ...springSoft, delay: Math.min(i, 12) * STAGGER }}
    >
      {children}
    </Tag>
  );
}

/** Single block revealUp on mount (y 6 → 0) with an optional delay. This is server-rendered, so it
 *  never branches on the motion preference (that would break hydration); MotionConfig
 *  reducedMotion="user" drops the transform and leaves only the opacity fade. */
export function RevealUp({ children, delay = 0, className = "", y = 6 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ ...springSoft, delay }}>
      {children}
    </motion.div>
  );
}
