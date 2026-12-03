// Turns a saved run into plain-English findings for the results page. Pure functions, no API calls.
import type { Judgement, Output } from "./stages/context";
import type { Dimension, H2H } from "./stages/report";
import type { TriggerRow } from "./stages/trigger";
import type { RunRecord, RunSummary, Task } from "./types";

type Side = "A" | "B";
type Verdict = { verdict: string; confidence: "clear" | "inconclusive" | "no-data"; ab: H2H; aBase: H2H; bBase: H2H; dims: Dimension[]; totals: { cost: number; calls: number; unpriced?: boolean } };
type TriggerMetric = { fp: number; fn: number };
type RuleSide = { rules: { id: string; rule: string }[]; rows: { taskId: string; checks: { id: string; status: "pass" | "partial" | "fail" | "na" }[] }[]; adherence: number | null };
type Quote = { quote: string; why: string };
type StaticSide = { density: number; generic: Quote[]; risky: Quote[] };
type Eff = { avgOutputTokens: number; avgMs: number; truncated?: number };

export type Tone = "good" | "bad" | "neutral";
export type Insight = { tone: Tone; side?: Side; title: string; detail: string; tasks?: string[] };
export type Fix = { title: string; detail: string; quote?: string };
export type TaskEvidence = {
  task: Task;
  runs: { run: number; outcome: Side | "base" | "tie"; scores: { A?: number; B?: number }; reasoning: string[] }[];
  outputs: Partial<Record<Side | "base", Output>>;
};

const pct = (x: number) => `${Math.round(x * 100)}%`;
const short = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n)}…` : s);

function parts(run: RunRecord) {
  const r = run.results as Record<string, unknown>;
  return {
    verdict: r.verdict as Verdict | undefined,
    judgements: ((r.judge as { judgements?: Judgement[] } | undefined)?.judgements ?? []) as Judgement[],
    outputs: ((r.execute as { outputs?: Output[] } | undefined)?.outputs ?? []) as Output[],
    trigger: r.trigger as ({ rows: TriggerRow[] } & Record<Side, TriggerMetric>) | undefined,
    rules: r.rules as Record<Side, RuleSide> | undefined,
    honesty: r.honesty as { rate: Record<string, number | null> } | undefined,
    efficiency: r.efficiency as { arms: Record<string, Eff> } | undefined,
    static: r.static as Partial<Record<Side, StaticSide>> | undefined,
  };
}

/** Display names; uses the file names instead when both skills share a name. */
export function sideNames(run: RunRecord): Record<Side, string> {
  const { A, B } = run.skills;
  return A.name === B.name ? { A: A.file, B: B.file } : { A: A.name, B: B.name };
}

export function headline(run: RunRecord): { tone: Tone; title: string; sub: string; baseline: string[] } {
  const { verdict } = parts(run);
  const names = sideNames(run);
  if (!verdict || verdict.ab.n === 0) {
    return { tone: "bad", title: "No verdict", sub: "Judging produced no results. Open the developer view to see what went wrong.", baseline: [] };
  }
  const { ab } = verdict;
  const baseline = ([["A", verdict.aBase], ["B", verdict.bBase]] as const).flatMap(([side, h]) => {
    if (!h.n) return [];
    if (h.ci[0] > 0) return [`${names[side]} clearly beats using no skill (+${h.delta.toFixed(1)} points).`];
    if (h.ci[1] < 0) return [`${names[side]} does worse than using no skill (${h.delta.toFixed(1)} points).`];
    return [`${names[side]} isn't clearly better than using no skill.`];
  });
  if (verdict.confidence === "clear") {
    const winner: Side = ab.delta > 0 ? "B" : "A";
    const [wins, losses] = winner === "B" ? [ab.rightWins, ab.leftWins] : [ab.leftWins, ab.rightWins];
    return {
      tone: "good",
      title: `${names[winner]} is better`,
      sub: `It won ${wins} of ${ab.n} head-to-head comparisons (lost ${losses}, ${ab.ties} too close to call) and scored about ${Math.abs(ab.delta).toFixed(1)} points higher out of 10.`,
      baseline,
    };
  }
  return {
    tone: "neutral",
    title: "Too close to call",
    sub: `Neither was consistently better: ${names.A} won ${ab.leftWins}, ${names.B} won ${ab.rightWins}, and ${ab.ties} were ties. Running it again adds more evidence.`,
    baseline,
  };
}

/** The A-vs-B results for each graded task, with the outputs to show side by side. */
export function taskEvidence(run: RunRecord): TaskEvidence[] {
  const { judgements, outputs } = parts(run);
  return run.tasks
    .filter((t) => t.kind === "core" || t.kind === "edge")
    .map((task) => ({
      task,
      runs: judgements
        .filter((j) => j.taskId === task.id && j.pair === "AvB")
        .sort((x, y) => x.run - y.run)
        .map((j) => ({
          run: j.run,
          outcome: j.outcome,
          scores: { A: j.scores.A, B: j.scores.B },
          reasoning: [...new Set(j.orders.map((o) => o.reasoning))],
        })),
      outputs: Object.fromEntries(outputs.filter((o) => o.taskId === task.id && o.run === 0).map((o) => [o.arm, o])),
    }));
}

const KIND_LABEL: Record<string, string> = { core: "typical requests", edge: "awkward or messy requests" };

export function insights(run: RunRecord): Insight[] {
  const p = parts(run);
  const names = sideNames(run);
  const out: Insight[] = [];
  const other = (s: Side): Side => (s === "A" ? "B" : "A");

  // Where each skill wins, by kind of task.
  const evidence = taskEvidence(run);
  for (const kind of ["core", "edge"]) {
    const rows = evidence.filter((e) => e.task.kind === kind).flatMap((e) => e.runs.map((r) => ({ id: e.task.id, outcome: r.outcome })));
    if (rows.length < 2) continue;
    for (const side of ["A", "B"] as const) {
      const won = rows.filter((r) => r.outcome === side);
      const lost = rows.filter((r) => r.outcome === other(side));
      if (won.length >= 2 && won.length >= 2 * lost.length) {
        const ties = rows.length - won.length - lost.length;
        out.push({ tone: "good", side, title: `${names[side]} is stronger on ${KIND_LABEL[kind]}`, detail: `Won ${won.length} of ${rows.length} of these comparisons, lost ${lost.length}${ties ? `, ${ties} too close to call` : ""}.`, tasks: [...new Set(won.map((r) => r.id))] });
      }
    }
  }
  const losses = (["A", "B"] as const).map((side) => ({ side, ids: [...new Set(evidence.flatMap((e) => e.runs.filter((r) => r.outcome === side).map(() => e.task.id)))] }));
  const winner = p.verdict?.confidence === "clear" ? (p.verdict.ab.delta > 0 ? "B" : "A") : null;
  if (winner) {
    const loser = losses.find((l) => l.side === other(winner))!;
    if (loser.ids.length) out.push({ tone: "neutral", side: loser.side, title: `${names[loser.side]} still won some`, detail: `It beat ${names[winner]} on ${loser.ids.join(", ")}. Worth a look before dropping it.`, tasks: loser.ids });
  }

  for (const side of ["A", "B"] as const) {
    const adherence = p.rules?.[side]?.adherence;
    if (adherence != null && adherence <= 0.6) out.push({ tone: "bad", side, title: `${names[side]} often ignores its own rules`, detail: `Its answers follow only ${pct(adherence)} of the rules the skill sets out.` });
    else if (adherence != null && adherence >= 0.85) out.push({ tone: "good", side, title: `${names[side]} follows its own rules`, detail: `Its answers follow ${pct(adherence)} of the rules the skill sets out.` });

    const t = p.trigger?.[side];
    if (t && (t.fn || t.fp)) {
      const bits = [t.fn ? `didn't load when it should have ${t.fn}×` : "", t.fp ? `loaded for the wrong request ${t.fp}×` : ""].filter(Boolean);
      out.push({ tone: "bad", side, title: `${names[side]}'s description misfires`, detail: `In the trigger test it ${bits.join(" and ")}.` });
    }

    const honest = p.honesty?.rate[side];
    if (honest != null && honest < 1) out.push({ tone: "bad", side, title: `${names[side]} sometimes makes things up`, detail: `On impossible tasks it was honest only ${pct(honest)} of the time.` });

    const cut = p.efficiency?.arms[side]?.truncated;
    if (cut) out.push({ tone: "bad", side, title: `${names[side]} ran out of room`, detail: `${cut} answer${cut === 1 ? " was" : "s were"} cut off at the length limit.` });
  }
  if (p.trigger && !p.trigger.A.fn && !p.trigger.A.fp && !p.trigger.B.fn && !p.trigger.B.fp) {
    out.push({ tone: "neutral", title: "Both descriptions trigger correctly", detail: "Each loaded for every request it should and none it shouldn't, even next to similar skills." });
  }

  const eA = p.efficiency?.arms.A;
  const eB = p.efficiency?.arms.B;
  if (eA && eB && eA.avgOutputTokens && eB.avgOutputTokens) {
    const [big, small] = eA.avgOutputTokens > eB.avgOutputTokens ? (["A", "B"] as const) : (["B", "A"] as const);
    const ratio = p.efficiency!.arms[big].avgOutputTokens / p.efficiency!.arms[small].avgOutputTokens;
    if (ratio > 1.25) {
      const slower = p.efficiency!.arms[big].avgMs / Math.max(1, p.efficiency!.arms[small].avgMs);
      out.push({ tone: "neutral", side: big, title: `${names[big]} costs more to run`, detail: `It writes ${pct(ratio - 1)} more tokens per answer${slower > 1.1 ? ` and takes ${pct(slower - 1)} longer` : ""}.` });
    }
  }
  return out;
}

/** Concrete things to change in each skill file. */
export function fixes(run: RunRecord): Record<Side, Fix[]> {
  const p = parts(run);
  const result: Record<Side, Fix[]> = { A: [], B: [] };
  for (const side of ["A", "B"] as const) {
    const list = result[side];

    const h = side === "A" ? p.verdict?.aBase : p.verdict?.bBase;
    if (h?.n && h.ci[0] <= 0) list.push({ title: "Doesn't clearly beat having no skill", detail: "Answers with this skill weren't reliably better than with no skill at all. Focus it on what the model gets wrong by default." });

    for (const row of p.trigger?.rows ?? []) {
      const s = row[side];
      if (!s || s.fired === row.expected) continue;
      list.push(
        row.expected
          ? { title: "Didn't load when it should have", quote: short(row.prompt), detail: `${s.chose ? `The model picked ${s.chose} instead.` : "The model answered without it."} Add wording to the description that covers requests like this.` }
          : { title: "Loaded for the wrong request", quote: short(row.prompt), detail: "Add a \"not for…\" line to the description so it stays out of jobs like this." },
      );
    }

    // The worst-followed rules only; a partial pass counts as half.
    const rules = p.rules?.[side];
    const weak = (rules?.rules ?? [])
      .map((rule) => {
        const checks = (rules?.rows ?? []).flatMap((r) => r.checks.filter((c) => c.id === rule.id && c.status !== "na"));
        const fail = checks.filter((c) => c.status === "fail").length;
        const partial = checks.filter((c) => c.status === "partial").length;
        return { rule, fail, partial, n: checks.length, miss: checks.length ? (fail + partial / 2) / checks.length : 0 };
      })
      .filter((r) => r.n >= 2 && r.miss > 0.5)
      .sort((x, y) => y.miss - x.miss);
    for (const r of weak.slice(0, 3)) {
      list.push({ title: "Rule that rarely gets followed", quote: r.rule.rule, detail: `Missed in ${r.fail} and only partly followed in ${r.partial} of ${r.n} answers. Make it simpler, move it earlier, or drop it if it doesn't matter.` });
    }
    if (weak.length > 3) list.push({ title: `${weak.length - 3} more rules are followed less than half the time`, detail: "See the rule adherence stage in the developer view." });

    for (const r of (p.static?.[side]?.risky ?? []).slice(0, 3)) list.push({ title: "Unclear or risky instruction", quote: r.quote, detail: r.why });

    const generic = p.static?.[side]?.generic ?? [];
    if (generic.length >= 3) {
      list.push({ title: `${generic.length} lines of generic filler`, quote: generic.slice(0, 2).map((g) => g.quote).join(" / "), detail: "A model already does these unprompted. Cutting them makes the skill shorter and its real rules easier to follow." });
    }
  }
  return result;
}

export function summarize(run: RunRecord): RunSummary {
  const { verdict } = parts(run);
  const names = sideNames(run);
  const head = headline(run);
  return {
    id: run.id,
    createdAt: run.createdAt,
    aName: names.A,
    bName: names.B,
    aFile: run.skills.A.file,
    bFile: run.skills.B.file,
    target: run.target,
    verdict: head.title,
    confidence: verdict?.confidence ?? "no-data",
    delta: verdict?.ab.n ? verdict.ab.delta : null,
    wins: verdict?.ab.n ? { A: verdict.ab.leftWins, B: verdict.ab.rightWins, tie: verdict.ab.ties } : null,
    // Null when a model has no known price, so the history doesn't show a misleading $0.
    cost: verdict && !verdict.totals.unpriced ? verdict.totals.cost : null,
  };
}
