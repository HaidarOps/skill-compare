"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Motion honours the OS reduced-motion setting everywhere (product spec §6). */
export function Providers({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
