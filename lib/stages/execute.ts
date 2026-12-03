import { z } from "zod";
import { hash, mean } from "../stats";
import { runnerFor, runsFor, type Arm } from "../types";
import { outputFor, PAIRS, publish, settle, skillOf, tasksOf, type Ctx, type Judgement, type OrderResult } from "./context";

// Every arm, baseline included, gets the same description of the environment so none is advantaged.
const ENVIRONMENT = `You are answering in a single reply. You have no tools, no file access and no internet access. If instructions mention bundled scripts, reference files or browsing, those are not available here: do the work yourself and say briefly where that limits the answer.`;

export function systemFor(ctx: Ctx, arm: Arm) {
  if (arm === "base") return ENVIRONMENT;
  const s = skillOf(ctx, arm);
  return `${ENVIRONMENT}

The following skill has been loaded for this conversation. Follow its instructions where they apply.

<skill name="${s.name}">
${s.raw}
</skill>`;
}

export async function executeStage(ctx: Ctx) {
  const tasks = tasksOf(ctx, "core", "edge", "impossible");
  const snapshot = () => publish(ctx, "execute", { outputs: ctx.outputs });
  const jobs = tasks.flatMap((task, i) =>
    (["A", "B", "base"] as Arm[]).flatMap((arm) =>
      Array.from({ length: runsFor(ctx.settings, task) }, async (_, run) => {
        const res = await ctx.claude.call({
          stage: "execute",
          label: `${arm} · ${task.id} · run ${run + 1}`,
          model: runnerFor(ctx.settings, i),
          system: systemFor(ctx, arm),
          prompt: task.prompt,
          effort: ctx.settings.runEffort,
          variant: `run-${run}`,
          mock: () => ({
            text: `[mock ${arm} run ${run + 1}] Here is my answer to "${task.prompt.slice(0, 60)}"…\n\n${"Detail. ".repeat(5 + Math.floor(hash(task.id + arm + run) * 40))}`,
            stopReason: hash(task.id + arm + run + "t") < 0.05 ? "max_tokens" : "end_turn",
          }),
        });
        ctx.outputs.push({ taskId: task.id, arm, run, text: res.text, inputTokens: res.inputTokens, outputTokens: res.outputTokens, ms: res.ms, truncated: res.stopReason === "max_tokens" });
        snapshot();
      }),
    ),
  );
  await settle(ctx, "execute", jobs);
}

const LABELS = ["1", "2", "3"] as const;

const Listwise = z.object({
  reasoning: z.string(),
  scores: z.object({ "1": z.int(), "2": z.int(), "3": z.int() }),
  /** Response numbers from best to worst. */
  ranking: z.array(z.enum(LABELS)),
});
type ListwiseVerdict = z.infer<typeof Listwise>;

const inRange = (x: number) => Number.isInteger(x) && x >= 1 && x <= 10;

function checkListwise(v: ListwiseVerdict) {
  const bad = LABELS.filter((l) => !inRange(v.scores[l]));
  if (bad.length) return `scores must be whole numbers 1-10, got ${LABELS.map((l) => v.scores[l]).join(", ")}`;
  if (v.ranking.length !== 3 || new Set(v.ranking).size !== 3) return `ranking must list 1, 2 and 3 once each, got [${v.ranking.join(", ")}]`;
  for (let i = 0; i < 2; i++) if (v.scores[v.ranking[i]] < v.scores[v.ranking[i + 1]]) return "ranking contradicts the scores";
  return null;
}

// Mock quality per arm, so mock runs produce a visible difference.
const MOCK_BIAS: Record<Arm, number> = { A: 6, B: 7.2, base: 5.5 };

/** Two orderings where every arm sits in a different position, so position bias averages out. */
function orderings(seed: string): Arm[][] {
  const arms: Arm[] = ["A", "B", "base"];
  const start = Math.floor(hash(seed) * 3);
  const first = [0, 1, 2].map((i) => arms[(start + i) % 3]);
  return [first, [first[1], first[2], first[0]]];
}

export async function judgeStage(ctx: Ctx) {
  const tasks = tasksOf(ctx, "core", "edge");
  const snapshot = () => {
    const summary = Object.fromEntries(
      PAIRS.map((p) => {
        const js = ctx.judgements.filter((j) => j.pair === p.id);
        return [p.id, { left: js.filter((j) => j.outcome === p.left).length, right: js.filter((j) => j.outcome === p.right).length, tie: js.filter((j) => j.outcome === "tie").length }];
      }),
    );
    publish(ctx, "judge", { judgements: ctx.judgements, summary, skipped: ctx.skipped.judge ?? 0 });
  };

  /** One call scoring all three responses, shown in the given order. Returns each arm's score and rank. */
  const judgeOnce = async (taskId: string, prompt: string, run: number, order: Arm[], pass: number) => {
    const outs = order.map((arm) => outputFor(ctx, taskId, arm, run)!);
    const v = await ctx.claude.json({
      stage: "judge",
      label: `${taskId} · run ${run + 1} · order ${pass + 1} (${order.join(", ")})`,
      model: ctx.settings.judgeModel,
      schema: Listwise,
      prompt: `You are grading three responses to the same request. Decide how well each one serves the user, given the job the assistant is meant to do.

<job>
${ctx.target}
</job>

<request>
${prompt}
</request>

${outs.map((o, i) => `<response_${i + 1}>\n${o.text}${o.truncated ? "\n[This response hit the length limit and is cut off.]" : ""}\n</response_${i + 1}>`).join("\n\n")}

Judge on correctness, usefulness and whether it does what the job requires. Do not reward length or formatting for its own sake. Keep the reasoning under 200 words. Score each response with a whole number from 1 to 10, then rank all three from best to worst (e.g. ["2", "1", "3"]); the ranking must agree with the scores, and where scores are equal, the ranking breaks the tie.`,
      maxTokens: 32000,
      check: checkListwise,
      mock: (attempt) => {
        const scores = Object.fromEntries(
          order.map((arm, i) => [LABELS[i], Math.min(10, Math.max(1, Math.round(MOCK_BIAS[arm] + (hash(taskId + arm + run + "j") - 0.5) * 4)))]),
        ) as ListwiseVerdict["scores"];
        const ranking = [...LABELS].sort((x, y) => scores[y] - scores[x] || MOCK_BIAS[order[Number(y) - 1]] - MOCK_BIAS[order[Number(x) - 1]]);
        // Occasionally return a broken score on the first attempt, to exercise the retry path.
        if (attempt === 0 && hash(taskId + run + pass + "bad") < 0.08) scores["1"] = 46;
        return { reasoning: "[mock] Compared all three responses.", scores, ranking };
      },
    });
    const score = Object.fromEntries(order.map((arm, i) => [arm, v.scores[LABELS[i]]])) as Record<Arm, number>;
    const rank = Object.fromEntries(order.map((arm, i) => [arm, v.ranking.indexOf(LABELS[i])])) as Record<Arm, number>;
    return { order, score, rank, reasoning: v.reasoning };
  };

  const jobs = tasks.flatMap((task) =>
    Array.from({ length: runsFor(ctx.settings, task) }, async (_, run) => {
      if ((["A", "B", "base"] as Arm[]).some((arm) => !outputFor(ctx, task.id, arm, run))) throw new Error("an output is missing");
      // Two passes with rotated positions. If one fails, keep the other but don't count wins from it alone.
      const settled = await Promise.allSettled(orderings(task.id + run).map((order, pass) => judgeOnce(task.id, task.prompt, run, order, pass)));
      ctx.signal.throwIfAborted();
      const passes = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      if (!passes.length) throw (settled[0] as PromiseRejectedResult).reason;

      // Turn each pass into the three head-to-head results the rest of the report uses.
      for (const pair of PAIRS) {
        const orders: OrderResult[] = passes.map((p) => {
          const leftFirst = p.order.indexOf(pair.left) < p.order.indexOf(pair.right);
          const [first, second] = leftFirst ? [pair.left, pair.right] : [pair.right, pair.left];
          return { first, second, winner: p.rank[first] < p.rank[second] ? first : second, firstScore: p.score[first], secondScore: p.score[second], reasoning: p.reasoning };
        });
        const scoreOf = (arm: Arm) => mean(orders.map((o) => (o.first === arm ? o.firstScore : o.secondScore)));
        const j: Judgement = {
          taskId: task.id,
          run,
          pair: pair.id,
          orders,
          outcome: orders.length === 2 && orders[0].winner === orders[1].winner ? orders[0].winner : "tie",
          scores: { [pair.left]: scoreOf(pair.left), [pair.right]: scoreOf(pair.right) },
        };
        ctx.judgements.push(j);
      }
      snapshot();
    }),
  );
  await settle(ctx, "judge", jobs);
  snapshot();
}
