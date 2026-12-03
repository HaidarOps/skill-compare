import type { Claude } from "../claude";
import type { Skill } from "../skill";
import type { Arm, RunEvent, Settings, StageId, Task } from "../types";

export type Output = {
  taskId: string;
  arm: Arm;
  run: number;
  text: string;
  inputTokens: number;
  outputTokens: number;
  ms: number;
  /** The model hit max_tokens, so the answer is cut off. */
  truncated: boolean;
};

export type PairId = "AvB" | "Avbase" | "Bvbase";
export const PAIRS: { id: PairId; left: Arm; right: Arm }[] = [
  { id: "AvB", left: "A", right: "B" },
  { id: "Avbase", left: "A", right: "base" },
  { id: "Bvbase", left: "B", right: "base" },
];

export type OrderResult = { first: Arm; second: Arm; winner: Arm | "tie"; firstScore: number; secondScore: number; reasoning: string };
export type Judgement = {
  taskId: string;
  run: number;
  pair: PairId;
  /** Usually two (both orders); one if the other order failed. */
  orders: OrderResult[];
  /** A win only counts when both orders ran and agree. */
  outcome: Arm | "tie";
  /** Each arm's score averaged over the orders that ran. */
  scores: Partial<Record<Arm, number>>;
};

export type Neighbour = { name: string; description: string };

export type Ctx = {
  a: Skill;
  b: Skill;
  target: string;
  settings: Settings;
  claude: Claude;
  signal: AbortSignal;
  emit: (e: RunEvent) => void;
  tasks: Task[];
  /** Skills that do jobs next to this one, used as trigger distractors. */
  neighbours: Neighbour[];
  outputs: Output[];
  judgements: Judgement[];
  results: Partial<Record<StageId, unknown>>;
  /** Items per stage that failed even after a retry and were skipped. */
  skipped: Partial<Record<StageId, number>>;
};

export function publish(ctx: Ctx, stage: StageId, data: unknown) {
  ctx.results[stage] = data;
  ctx.emit({ type: "data", stage, data });
}

/**
 * Runs every job; one failing doesn't stop the others. Failures are counted against the stage.
 * If every job failed, the first error is thrown so the stage shows the real cause.
 */
export async function settle(ctx: Ctx, stage: StageId, jobs: Promise<unknown>[]) {
  const results = await Promise.allSettled(jobs);
  ctx.signal.throwIfAborted();
  const failures = results.flatMap((r) => (r.status === "rejected" ? [r.reason] : []));
  if (!failures.length) return;
  if (failures.length === results.length) {
    const reason = failures[0] instanceof Error ? failures[0].message : String(failures[0]);
    throw new Error(`All ${failures.length} items failed. First error: ${reason}`);
  }
  ctx.skipped[stage] = (ctx.skipped[stage] ?? 0) + failures.length;
}

export const skillOf = (ctx: Ctx, arm: "A" | "B") => (arm === "A" ? ctx.a : ctx.b);

/** The skill's name, plus its file name when both skills share a name. */
export function labelOf(ctx: Ctx, arm: "A" | "B") {
  const s = skillOf(ctx, arm);
  return ctx.a.name === ctx.b.name ? `${s.name} · ${s.file}` : s.name;
}

export const tasksOf = (ctx: Ctx, ...kinds: Task["kind"][]) => ctx.tasks.filter((t) => kinds.includes(t.kind));

export const outputFor = (ctx: Ctx, taskId: string, arm: Arm, run: number) =>
  ctx.outputs.find((o) => o.taskId === taskId && o.arm === arm && o.run === run);
