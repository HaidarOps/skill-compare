import { createClaude } from "./claude";
import { saveRun } from "./runs";
import type { Skill } from "./skill";
import type { Ctx } from "./stages/context";
import { executeStage, judgeStage } from "./stages/execute";
import { honestyStage, rulesStage, staticStage } from "./stages/grading";
import { efficiencyStage, verdictStage } from "./stages/report";
import { parseStage, tasksStage } from "./stages/setup";
import { triggerStage } from "./stages/trigger";
import type { CallLog, RunEvent, Settings, StageId, StageState } from "./types";

/** `owner` is the anonymous visitor the run is saved under. */
type Input = { a: Skill; b: Skill; target: string; settings: Settings; owner: string; signal: AbortSignal; emit: (e: RunEvent) => void };

/** Runs every stage, streaming events as it goes. Saves the run and returns its id. */
export async function runPipeline({ a, b, target, settings, owner, signal, emit: send }: Input): Promise<string> {
  const started = Date.now();
  const calls: CallLog[] = [];
  const stages: Partial<Record<StageId, StageState>> = {};
  const emit = (e: RunEvent) => {
    if (e.type === "stage") stages[e.stage] = { status: e.status, error: e.error, warning: e.warning };
    send(e);
  };
  const record = (e: RunEvent) => {
    if (e.type === "call") calls.push(e.call);
    emit(e);
  };
  const ctx: Ctx = { a, b, target, settings, signal, emit: record, claude: createClaude(signal, record, { concurrency: settings.concurrency, reuse: settings.reuse }), tasks: [], neighbours: [], outputs: [], judgements: [], results: {}, skipped: {} };

  // A failed stage is reported and the run carries on; later stages work with whatever data exists.
  const stage = async (id: StageId, fn: (ctx: Ctx) => Promise<void>) => {
    emit({ type: "stage", stage: id, status: "running" });
    try {
      await fn(ctx);
      const skipped = ctx.skipped[id];
      emit({ type: "stage", stage: id, status: "done", warning: skipped ? `${skipped} item${skipped === 1 ? "" : "s"} failed after a retry and ${skipped === 1 ? "was" : "were"} skipped. See the red entries in the call list.` : undefined });
    } catch (err) {
      emit({ type: "stage", stage: id, status: "error", error: signal.aborted ? "Stopped" : err instanceof Error ? err.message : String(err) });
      if (signal.aborted) throw err;
    }
  };

  await stage("parse", parseStage);
  await stage("tasks", tasksStage);
  if (!ctx.tasks.length) throw new Error("Task generation failed, so there is nothing to test.");

  // Independent stages run side by side; the shared concurrency limit in createClaude keeps the API load bounded.
  await Promise.all([
    stage("trigger", triggerStage),
    stage("static", staticStage),
    (async () => {
      await stage("execute", executeStage);
      await Promise.all([
        (async () => {
          await stage("judge", judgeStage);
          await stage("efficiency", efficiencyStage);
        })(),
        stage("rules", rulesStage),
        stage("honesty", honestyStage),
      ]);
    })(),
  ]);
  await stage("verdict", verdictStage);

  const slug = (s: string) => s.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  const createdAt = new Date().toISOString();
  // The random part makes the id unguessable, since anyone with a results link can open it.
  const id = `${createdAt.replace(/[:.]/g, "-")}_${slug(a.name)}_vs_${slug(b.name)}_${crypto.randomUUID().slice(0, 8)}`;
  const meta = (s: Skill) => ({ file: s.file, name: s.name, description: s.description, raw: s.raw });
  await saveRun({ id, createdAt, durationMs: Date.now() - started, skills: { A: meta(a), B: meta(b) }, target, settings, tasks: ctx.tasks, stages, results: ctx.results, calls }, owner);
  return id;
}
