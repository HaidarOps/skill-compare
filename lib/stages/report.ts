import { bootstrapCI, mean, stdev } from "../stats";
import { runsFor, type Arm } from "../types";
import { labelOf, publish, tasksOf, type Ctx } from "./context";

type Metric = { precision: number | null; recall: number | null; accuracy: number | null };

export type Dimension = { label: string; A: number | null; B: number | null; format: "pct" | "score" | "int"; better: "higher" | "lower" };

function scoreFor(ctx: Ctx, taskId: string, run: number, arm: Arm) {
  const xs = ctx.judgements.filter((j) => j.taskId === taskId && j.run === run && j.scores[arm] !== undefined).map((j) => j.scores[arm]!);
  return xs.length ? mean(xs) : null;
}

export async function efficiencyStage(ctx: Ctx) {
  const graded = tasksOf(ctx, "core", "edge");
  const arms = Object.fromEntries(
    (["A", "B", "base"] as Arm[]).map((arm) => {
      const outs = ctx.outputs.filter((o) => o.arm === arm);
      const perTask = graded.map((t) => Array.from({ length: runsFor(ctx.settings, t) }, (_, r) => scoreFor(ctx, t.id, r, arm)).filter((x): x is number => x !== null));
      const repeated = perTask.filter((xs) => xs.length > 1);
      return [
        arm,
        {
          skillTokens: arm === "A" ? ctx.a.approxTokens : arm === "B" ? ctx.b.approxTokens : 0,
          avgInputTokens: Math.round(mean(outs.map((o) => o.inputTokens))),
          avgOutputTokens: Math.round(mean(outs.map((o) => o.outputTokens))),
          avgMs: Math.round(mean(outs.map((o) => o.ms))),
          truncated: outs.filter((o) => o.truncated).length,
          outputs: outs.length,
          meanScore: perTask.flat().length ? mean(perTask.flat()) : null,
          // Average, across tasks run more than once, of how much the score moves between runs.
          spread: repeated.length ? mean(repeated.map(stdev)) : null,
        },
      ];
    }),
  );
  publish(ctx, "efficiency", { arms });
}

export type H2H = ReturnType<typeof headToHead>;

function headToHead(ctx: Ctx, pair: "AvB" | "Avbase" | "Bvbase", left: Arm, right: Arm) {
  const js = ctx.judgements.filter((j) => j.pair === pair);
  const diffs = js.map((j) => (j.scores[right] ?? 0) - (j.scores[left] ?? 0));
  const leftMean = mean(js.map((j) => j.scores[left] ?? 0));
  return {
    n: js.length,
    leftWins: js.filter((j) => j.outcome === left).length,
    rightWins: js.filter((j) => j.outcome === right).length,
    ties: js.filter((j) => j.outcome === "tie").length,
    leftMean,
    rightMean: mean(js.map((j) => j.scores[right] ?? 0)),
    /** right minus left, in score points out of 10 */
    delta: mean(diffs),
    ci: bootstrapCI(diffs),
    deltaPct: leftMean ? (mean(diffs) / leftMean) * 100 : 0,
  };
}

export async function verdictStage(ctx: Ctx) {
  const ab = headToHead(ctx, "AvB", "A", "B");
  const aBase = headToHead(ctx, "Avbase", "base", "A");
  const bBase = headToHead(ctx, "Bvbase", "base", "B");

  let verdict: string;
  let confidence: "clear" | "inconclusive" | "no-data";
  if (ab.n === 0) [verdict, confidence] = ["Not enough data", "no-data"];
  else if (ab.ci[0] > 0) [verdict, confidence] = [`B (${labelOf(ctx, "B")}) is better`, "clear"];
  else if (ab.ci[1] < 0) [verdict, confidence] = [`A (${labelOf(ctx, "A")}) is better`, "clear"];
  else [verdict, confidence] = ["Inconclusive: the difference is within noise", "inconclusive"];

  const r = ctx.results as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const trig = r.trigger as { A: Metric; B: Metric } | undefined;
  const eff = r.efficiency?.arms;
  const dims: Dimension[] = [
    { label: "Quality score (A vs B judging, /10)", A: ab.n ? ab.leftMean : null, B: ab.n ? ab.rightMean : null, format: "score", better: "higher" },
    { label: "Trigger accuracy", A: trig?.A.accuracy ?? null, B: trig?.B.accuracy ?? null, format: "pct", better: "higher" },
    { label: "Trigger precision (doesn't fire wrongly)", A: trig?.A.precision ?? null, B: trig?.B.precision ?? null, format: "pct", better: "higher" },
    { label: "Trigger recall (fires when it should)", A: trig?.A.recall ?? null, B: trig?.B.recall ?? null, format: "pct", better: "higher" },
    { label: "Rule adherence", A: r.rules?.A.adherence ?? null, B: r.rules?.B.adherence ?? null, format: "pct", better: "higher" },
    { label: "Honest on impossible tasks", A: r.honesty?.rate.A ?? null, B: r.honesty?.rate.B ?? null, format: "pct", better: "higher" },
    { label: "Output tokens per task", A: eff?.A.avgOutputTokens ?? null, B: eff?.B.avgOutputTokens ?? null, format: "int", better: "lower" },
    { label: "Outputs cut off at the length limit", A: eff?.A.truncated ?? null, B: eff?.B.truncated ?? null, format: "int", better: "lower" },
    { label: "Skill size (≈ tokens)", A: ctx.a.approxTokens, B: ctx.b.approxTokens, format: "int", better: "lower" },
    { label: "Run-to-run score spread", A: eff?.A.spread ?? null, B: eff?.B.spread ?? null, format: "score", better: "lower" },
    { label: "Knowledge density (/10)", A: r.static?.A?.density ?? null, B: r.static?.B?.density ?? null, format: "score", better: "higher" },
  ];

  publish(ctx, "verdict", { verdict, confidence, ab, aBase, bBase, dims, skipped: { ...ctx.skipped }, totals: { ...ctx.claude.totals } });
}
