"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { springSnappy } from "./motion";

// Button (product spec §3.2). Hover changes colour in 150ms, :active nudges down 1px (pressNudge),
// focus shows the ring, disabled is 50% opacity. `loading` swaps the label with labelSwap.
export type ButtonVariant = "primary" | "accent" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "default" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary/85",
  accent: "bg-accent text-on-accent shadow-[0_10px_15px_-3px_rgb(0_0_0/.1),0_4px_6px_-4px_rgb(0_0_0/.1)] hover:bg-[color-mix(in_oklab,var(--accent)_86%,var(--fg))]",
  outline: "border border-border bg-surface text-fg hover:bg-input/50",
  ghost: "text-muted-fg hover:bg-surface-muted hover:text-fg",
  danger: "border border-bad/40 bg-surface text-bad hover:bg-bad-soft",
};
const SIZE: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-md px-2.5 text-[13px]",
  default: "h-9 gap-1.5 rounded-lg px-3 text-sm",
  lg: "h-11 gap-2 rounded-md px-4 text-[15px]",
};

export function buttonClass(variant: ButtonVariant = "outline", size: ButtonSize = "default", extra = "") {
  return `inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-[background-color,color,border-color,translate] duration-150 ease-[cubic-bezier(.4,0,.2,1)] active:translate-y-px motion-reduce:active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 ${VARIANT[variant]} ${SIZE[size]} ${extra}`;
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; iconStart?: ReactNode; iconEnd?: ReactNode; className?: string };

/** Animates between labels: old moves up and out, new comes up from below (labelSwap, product §4). */
export function LabelSwap({ children, id }: { children: ReactNode; id: string }) {
  return (
    <span className="relative inline-grid overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={id} className="col-start-1 row-start-1" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={springSnappy}>
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-3.5 rounded-full border-[1.5px] border-current border-r-transparent animate-spin-slow motion-reduce:animate-none motion-reduce:border-r-current motion-reduce:opacity-60 ${className}`} />;
}

export function Button({ variant, size, iconStart, iconEnd, loading, loadingLabel, className = "", children, ...rest }: Common & ComponentProps<"button"> & { loading?: boolean; loadingLabel?: string }) {
  return (
    <button type="button" {...rest} aria-busy={loading || undefined} className={buttonClass(variant, size, `${iconEnd ? (size === "lg" ? "pr-3" : "pr-2") : ""} ${className}`)}>
      {loading ? <Spinner /> : iconStart}
      {loadingLabel !== undefined ? <LabelSwap id={loading ? "loading" : "idle"}>{loading ? loadingLabel : children}</LabelSwap> : children}
      {iconEnd}
    </button>
  );
}

export function ButtonLink({ variant, size, iconStart, iconEnd, className = "", children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link {...rest} className={buttonClass(variant, size, `${iconEnd ? (size === "lg" ? "pr-3" : "pr-2") : ""} ${className}`)}>
      {iconStart}
      {children}
      {iconEnd}
    </Link>
  );
}
