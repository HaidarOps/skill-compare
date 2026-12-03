"use client";

import { useRef, useState } from "react";
import type { CallLog, RunEvent, StageId, StageState } from "@/lib/types";

export type RunBody = { a: string; b: string; target: string };

/** Starts a comparison on the server and follows its event stream. */
export function useRun() {
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "error">("idle");
  const [stages, setStages] = useState<Partial<Record<StageId, StageState>>>({});
  const [data, setData] = useState<Partial<Record<StageId, unknown>>>({});
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  function handle(e: RunEvent) {
    if (e.type === "stage") setStages((s) => ({ ...s, [e.stage]: { status: e.status, error: e.error, warning: e.warning } }));
    else if (e.type === "call") setCalls((c) => [...c, e.call]);
    else if (e.type === "data") setData((d) => ({ ...d, [e.stage]: e.data }));
    else if (e.type === "done") setRunId(e.id);
    else if (e.type === "error") setError(e.message);
  }

  async function start(body: RunBody) {
    setStages({});
    setData({});
    setCalls([]);
    setError(null);
    setRunId(null);
    setStartedAt(Date.now());
    setPhase("running");
    const controller = new AbortController();
    abortRef.current = controller;
    let failed = false;
    try {
      const res = await fetch("/api/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: controller.signal });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const event = JSON.parse(part.slice(6)) as RunEvent;
          if (event.type === "error") failed = true;
          handle(event);
        }
      }
    } catch (err) {
      failed = true;
      setError(controller.signal.aborted ? "Run stopped." : err instanceof Error ? err.message : String(err));
    } finally {
      setPhase(failed ? "error" : "done");
      abortRef.current = null;
    }
  }

  return { phase, stages, data, calls, error, runId, startedAt, start, stop: () => abortRef.current?.abort() };
}
