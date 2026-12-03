import type { ReactNode } from "react";

// SectionHeader (product spec §3.4): split-start, split-center or stacked, with an optional
// studio-style mono index ("01") and bracketed count badge pinned to the title.
export function SectionHeader({
  title,
  lead,
  action,
  index,
  count,
  variant = "split-center",
  as: H = "h2",
  id,
}: {
  title: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  index?: string;
  count?: ReactNode;
  variant?: "split-start" | "split-center" | "stacked";
  as?: "h1" | "h2" | "h3";
  id?: string;
}) {
  const heading = (
    <div className="min-w-0">
      {index && <div className="caption-mono mb-2 text-muted-fg">{index}</div>}
      <H id={id} className={`scroll-mt-24 font-semibold ${H === "h1" ? "text-h1" : "text-h2"}`}>
        {title}
        {count != null && <sup className="caption-mono ml-2 align-super text-[11px] text-muted-fg">[ {count} ]</sup>}
      </H>
    </div>
  );
  if (variant === "stacked")
    return (
      <div className="space-y-3">
        {heading}
        {lead && <p className="max-w-2xl text-lead text-muted-fg">{lead}</p>}
        {action}
      </div>
    );
  if (variant === "split-start")
    return (
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-16">
        {heading}
        <div className="space-y-4 lg:pt-6">
          {lead && <p className="max-w-xl text-lead text-muted-fg">{lead}</p>}
          {action}
        </div>
      </div>
    );
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 space-y-2">
        {heading}
        {lead && <p className="max-w-2xl text-[15px] text-muted-fg">{lead}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

/** One hairline inside the content width (product spec §3.3). */
export function Divider({ className = "" }: { className?: string }) {
  return <hr className={`border-0 border-t border-border ${className}`} />;
}
