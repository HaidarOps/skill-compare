"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

// textScramble (studio spec §4 #8): a 3-character wave sweeps left to right over 0.8s,
// substituting ~35% of characters inside the wave with block glyphs, then restores them.
// Repeats every `every` ms while `active`. The real text is always available to assistive tech.
const GLYPHS = "▖▗▘▙▚▛▜▝▞▟░▒▓";

export function Scramble({ text, active = true, every = 2400, className = "" }: { text: string; active?: boolean; every?: number; className?: string }) {
  const reduce = useReducedMotion();
  const [frame, setFrame] = useState<{ of: string; value: string } | null>(null);

  useEffect(() => {
    if (!active || reduce) return;
    let raf = 0;
    let timer: ReturnType<typeof setTimeout>;
    const sweep = () => {
      const start = performance.now();
      const tick = (t: number) => {
        const p = (t - start) / 800;
        if (p >= 1) {
          setFrame(null);
          timer = setTimeout(sweep, every);
          return;
        }
        const head = p * (text.length + 3);
        setFrame({
          of: text,
          value: [...text]
            .map((ch, i) => (ch !== " " && i <= head && i > head - 3 && Math.random() < 0.35 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch))
            .join(""),
        });
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    timer = setTimeout(sweep, 300);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [text, active, every, reduce]);

  return (
    <span className={className}>
      <span aria-hidden>{active && !reduce && frame?.of === text ? frame.value : text}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
