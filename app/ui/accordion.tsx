"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "./icons";

// Accordion (product spec §3.19) with accordionExpand: grid-template-rows 0fr → 1fr,
// 200ms ease-out-strong; open items get a 50% surface-muted fill and a chevron-up (icon swap).
// Controlled or uncontrolled. Content stays mounted only while open, so heavy panels stay cheap.
export function AccordionItem({
  title,
  meta,
  children,
  open: openProp,
  onToggle,
  defaultOpen = false,
  className = "",
  headerClassName = "",
  id,
  level = 3,
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  open?: boolean;
  onToggle?: () => void;
  defaultOpen?: boolean;
  className?: string;
  headerClassName?: string;
  id?: string;
  level?: 2 | 3 | 4;
}) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const toggle = onToggle ?? (() => setOwn((x) => !x));
  const uid = useId();
  const H = `h${level}` as "h3";
  return (
    <div id={id} className={`scroll-mt-24 transition-colors duration-200 ${open ? "bg-surface-muted/50" : ""} ${className}`}>
      <H className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${uid}-panel`}
          id={`${uid}-trigger`}
          onClick={toggle}
          className={`group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-surface-muted/60 ${headerClassName}`}
        >
          <span className="min-w-0 flex-1">{title}</span>
          {meta}
          <span className="text-muted-fg">{open ? <ChevronUp /> : <ChevronDown />}</span>
        </button>
      </H>
      <div
        id={`${uid}-panel`}
        role="region"
        aria-labelledby={`${uid}-trigger`}
        className={`grid transition-[grid-template-rows] duration-200 ease-out-strong motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">{open && children}</div>
      </div>
    </div>
  );
}

/** Bordered container whose items are separated by hairlines. */
export function Accordion({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface ${className}`}>{children}</div>;
}
