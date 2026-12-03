"use client";

import NumberFlow, { type Format } from "@number-flow/react";
import { useInView } from "motion/react";
import { useRef } from "react";

// AnimatedNumber / numberRoll (product spec §3.9, §4): per-digit reels roll from 0 to the value
// once it is 40% in view. Stats use 2000ms cubic-bezier(.2,0,0,1); digit opacity 450ms ease-out.
// An sr-only copy carries the final value; NumberFlow itself jumps under reduced motion.
export function AnimatedNumber({
  value,
  format,
  prefix,
  suffix,
  duration = 2000,
  className = "",
  label,
}: {
  value: number;
  format?: Format;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const final = `${prefix ?? ""}${new Intl.NumberFormat(undefined, format as Intl.NumberFormatOptions).format(value)}${suffix ?? ""}`;
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      <span aria-hidden>
        <NumberFlow
          value={inView ? value : 0}
          format={format}
          prefix={prefix}
          suffix={suffix}
          transformTiming={{ duration, easing: "cubic-bezier(.2,0,0,1)" }}
          spinTiming={{ duration, easing: "cubic-bezier(.2,0,0,1)" }}
          opacityTiming={{ duration: 450, easing: "ease-out" }}
          willChange
        />
      </span>
      <span className="sr-only">{label ? `${label}: ${final}` : final}</span>
    </span>
  );
}
