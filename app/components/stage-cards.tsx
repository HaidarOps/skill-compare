"use client";

import { useState } from "react";
import { STAGES, type CallLog, type StageId, type StageState } from "@/lib/types";
import { Accordion, AccordionItem } from "../ui/accordion";
import { MetaChip } from "../ui/badge";
import { Warning } from "../ui/icons";
import { StatusIcon } from "../ui/stepper";
import { StageBody } from "./stages";
import { CallList } from "./ui";

type Status = StageState["status"] | "pending";

/** The developer view: every stage with its data and the API calls behind it. */
export function StageCards({ stages, data, calls, names }: { stages: Partial<Record<StageId, StageState>>; data: Partial<Record<StageId, unknown>>; calls: CallLog[]; names: { A: string; B: string } }) {
  const [open, setOpen] = useState<Set<StageId>>(new Set());
  const toggle = (id: StageId) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <Accordion>
      {STAGES.map((st) => {
        const s: Status = stages[st.id]?.status ?? (data[st.id] ? "done" : "pending");
        const stageCalls = calls.filter((c) => c.stage === st.id);
        return (
          <AccordionItem
            key={st.id}
            open={open.has(st.id)}
            onToggle={() => toggle(st.id)}
            title={
              <span className="flex items-start gap-3">
                <StatusDot status={s} />
                <span className="min-w-0">
                  <span className="block font-medium">{st.title}</span>
                  <span className="block text-xs text-muted-fg">{st.blurb}</span>
                </span>
              </span>
            }
            meta={
              <span className="hidden shrink-0 items-center gap-2 sm:flex">
                {stages[st.id]?.warning && <span className="flex items-center gap-1 text-xs text-warn"><Warning width={14} height={14} /> skipped items</span>}
                {stageCalls.length > 0 && <MetaChip>{stageCalls.length} calls</MetaChip>}
              </span>
            }
          >
            <div className="space-y-2 border-t border-border px-4 py-4">
              {stages[st.id]?.error && <p className="text-sm text-bad">Error: {stages[st.id]!.error}</p>}
              {stages[st.id]?.warning && <p className="text-sm text-warn">⚠ {stages[st.id]!.warning}</p>}
              <StageBody id={st.id} data={data[st.id]} names={names} />
              <CallList calls={stageCalls} />
            </div>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

export function StatusDot({ status }: { status: Status }) {
  return (
    <span className="mt-0.5" title={status}>
      <StatusIcon status={status} size="sm" />
    </span>
  );
}
