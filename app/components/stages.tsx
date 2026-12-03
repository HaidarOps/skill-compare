"use client";

import type { Judgement, Output } from "@/lib/stages/context";
import type { Dimension } from "@/lib/stages/report";
import type { TriggerRow } from "@/lib/stages/trigger";
import type { Arm, StageId, Task } from "@/lib/types";
import { Badge, Expandable, num, pct, Stat, Table, Td, Tick } from "./ui";

type Names = { A: string; B: string };
type AB<T> = { A: T; B: T };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function StageBody({ id, data, names }: { id: StageId; data: any; names: Names }) {
  if (!data) return <p className="text-sm text-muted-fg">Waiting…</p>;
  switch (id) {
    case "parse": return <Parse data={data} />;
    case "tasks": return <Tasks tasks={data.tasks} neighbours={data.neighbours ?? []} />;
    case "trigger": return <Trigger data={data} />;
    case "execute": return <Execute outputs={data.outputs} />;
    case "judge": return <Judge data={data} names={names} />;
    case "rules": return <Rules data={data} />;
    case "honesty": return <Honesty data={data} />;
    case "efficiency": return <Efficiency data={data} />;
    case "static": return <Static data={data} />;
    case "verdict": return <Verdict data={data} names={names} />;
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const KIND_LABEL: Record<Task["kind"], string> = { core: "core", nearMiss: "near-miss", edge: "edge", impossible: "impossible" };

function Kind({ kind }: { kind: string }) {
  return <span className="rounded-sm bg-surface-muted px-1.5 py-0.5 text-xs text-muted-fg">{KIND_LABEL[kind as Task["kind"]] ?? kind}</span>;
}

type SkillView = { file: string; name: string; description: string; approxTokens: number; lines: number };
function Parse({ data }: { data: AB<SkillView> }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {(["A", "B"] as const).map((arm) => (
        <div key={arm} className="rounded-lg border border-border bg-surface p-3">
          <div className="mb-1 flex items-center gap-2"><Badge kind={arm} /> <span className="font-medium">{data[arm].name}</span> <span className="text-xs text-muted-fg">{data[arm].file}</span></div>
          <div className="text-sm text-muted-fg">{data[arm].description}</div>
          <div className="mt-1 text-xs text-muted-fg">≈{data[arm].approxTokens.toLocaleString()} tokens · {data[arm].lines} lines</div>
        </div>
      ))}
    </div>
  );
}

type NamedSkill = { name: string; description: string };

function Tasks({ tasks, neighbours }: { tasks: Task[]; neighbours: NamedSkill[] }) {
  return (
    <div className="space-y-3">
      {neighbours.length > 0 && (
        <div className="text-xs">
          <div className="font-medium text-muted-fg">Neighbouring skills (used as trigger distractors)</div>
          <ul className="mt-1 space-y-0.5">{neighbours.map((n) => <li key={n.name}><span className="font-mono">{n.name}</span> <span className="text-muted-fg">{n.description}</span></li>)}</ul>
        </div>
      )}
      <Table head={["ID", "Kind", "Prompt", "What it tests"]}>
        {tasks.map((t) => (
          <tr key={t.id}>
            <Td className="whitespace-nowrap font-mono text-xs">{t.id}</Td>
            <Td><Kind kind={t.kind} /></Td>
            <Td><Expandable text={t.prompt} /></Td>
            <Td className="text-xs text-muted-fg">{t.why}</Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

type TriggerMetric = { precision: number | null; recall: number | null; accuracy: number | null; tp: number; fp: number; fn: number; tn: number };
function Trigger({ data }: { data: { rows: TriggerRow[]; A: TriggerMetric; B: TriggerMetric; distractors: NamedSkill[] } }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {(["A", "B"] as const).map((arm) => (
          <div key={arm} className="flex flex-wrap items-center gap-2">
            <Badge kind={arm} />
            <Stat label="Accuracy" value={pct(data[arm].accuracy)} />
            <Stat label="Precision" value={pct(data[arm].precision)} sub={`${data[arm].fp} false fires`} />
            <Stat label="Recall" value={pct(data[arm].recall)} sub={`${data[arm].fn} misses`} />
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-fg">Each skill was offered alongside these distractors: {data.distractors.map((d) => d.name).join(", ")}.</p>
      <Table head={["Kind", "Prompt", "Should fire?", "A", "B"]}>
        {data.rows.map((r) => (
          <tr key={r.taskId}>
            <Td><Kind kind={r.kind} /></Td>
            <Td><Expandable text={r.prompt} max={120} /></Td>
            <Td>{r.expected ? "yes" : "no"}</Td>
            {(["A", "B"] as const).map((arm) => {
              const side = r[arm];
              return (
                <Td key={arm}>
                  {side ? (
                    <Tick ok={side.fired === r.expected}>
                      {side.fired ? "fired" : "no"}
                      {side.chose && !side.fired && <span className="text-xs"> (picked {side.chose})</span>}
                    </Tick>
                  ) : <Tick ok={null} />}
                </Td>
              );
            })}
          </tr>
        ))}
      </Table>
    </div>
  );
}

function Execute({ outputs }: { outputs: Output[] }) {
  const taskIds = [...new Set(outputs.map((o) => o.taskId))].sort();
  return (
    <Table head={["Task", "A", "B", "Baseline (no skill)"]}>
      {taskIds.map((id) => (
        <tr key={id}>
          <Td className="whitespace-nowrap font-mono text-xs">{id}</Td>
          {(["A", "B", "base"] as Arm[]).map((arm) => (
            <Td key={arm} className="min-w-56">
              {outputs
                .filter((o) => o.taskId === id && o.arm === arm)
                .sort((x, y) => x.run - y.run)
                .map((o) => (
                  <details key={o.run} className="mb-1">
                    <summary className="cursor-pointer text-xs text-muted-fg">
                      run {o.run + 1} · {o.outputTokens} tok · {(o.ms / 1000).toFixed(1)}s
                      {o.truncated && <span className="ml-1 rounded-sm bg-warn-soft px-1 text-warn">cut off</span>}
                    </summary>
                    <div className="mt-1 max-h-80 overflow-auto rounded-md bg-surface-sunk p-2"><Expandable text={o.text} max={600} /></div>
                  </details>
                ))}
            </Td>
          ))}
        </tr>
      ))}
    </Table>
  );
}

const PAIR_LABEL = { AvB: ["A", "B"], Avbase: ["A", "base"], Bvbase: ["B", "base"] } as const;

function Judge({ data, names }: { data: { judgements: Judgement[]; summary: Record<string, { left: number; right: number; tie: number }>; skipped?: number }; names: Names }) {
  const sorted = [...data.judgements].sort((x, y) => x.taskId.localeCompare(y.taskId) || x.run - y.run || x.pair.localeCompare(y.pair));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {Object.entries(data.summary).map(([pair, s]) => {
          const [l, r] = PAIR_LABEL[pair as keyof typeof PAIR_LABEL];
          return <Stat key={pair} label={`${l === "A" ? names.A : names.B} vs ${r === "base" ? "baseline" : names.B}`} value={`${s.left} – ${s.tie} – ${s.right}`} sub={`${l} wins · ties · ${r} wins`} />;
        })}
      </div>
      {(data.skipped ?? 0) > 0 && <p className="text-xs text-warn">{data.skipped} comparison(s) failed in both orders and are left out.</p>}
      <Table head={["Task", "Run", "Pair", "Order 1", "Order 2", "Counted as", "Scores", "Reasoning"]}>
        {sorted.map((j) => (
          <tr key={`${j.taskId}-${j.run}-${j.pair}`}>
            <Td className="font-mono text-xs">{j.taskId}</Td>
            <Td>{j.run + 1}</Td>
            <Td className="whitespace-nowrap text-xs">{PAIR_LABEL[j.pair][0]} vs {PAIR_LABEL[j.pair][1]}</Td>
            {[0, 1].map((i) => (
              <Td key={i} className="whitespace-nowrap text-xs">
                {j.orders[i] && <>{j.orders[i].first} shown first → <Badge kind={j.orders[i].winner} /></>}
              </Td>
            ))}
            <Td>
              <Badge kind={j.outcome} />
              {j.orders.length < 2 ? (
                <div className="text-[10px] text-warn">one order failed</div>
              ) : j.orders[0].winner !== j.orders[1].winner && <div className="text-[10px] text-muted-fg">orders disagreed</div>}
            </Td>
            <Td className="whitespace-nowrap text-xs">{Object.entries(j.scores).map(([arm, s]) => `${arm} ${num(s)}`).join(" · ")}</Td>
            <Td className="min-w-64 text-xs"><Expandable text={j.orders.map((o) => `[${o.first} first] ${o.reasoning}`).join("\n\n")} max={140} /></Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

type RuleSide = {
  rules: { id: string; rule: string }[];
  skipped?: { rule: string; reason: string }[];
  rows: { taskId: string; checks: { id: string; status: "pass" | "partial" | "fail" | "na"; note: string }[] }[];
  adherence: number | null;
};
function Rules({ data }: { data: AB<RuleSide> }) {
  const cell = { pass: "bg-good-soft text-good", partial: "bg-warn-soft text-warn", fail: "bg-bad-soft text-bad", na: "text-muted-fg" };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {(["A", "B"] as const).map((arm) => {
        const side = data[arm];
        const rows = [...side.rows].sort((x, y) => x.taskId.localeCompare(y.taskId));
        return (
          <div key={arm} className="space-y-2">
            <div className="flex items-center gap-2"><Badge kind={arm} /> <span className="font-medium">Adherence {pct(side.adherence)}</span></div>
            {side.rules.length === 0 ? <p className="text-sm text-muted-fg">No checkable hard rules found.</p> : (
              <>
                <ol className="space-y-0.5 text-xs">{side.rules.map((r) => <li key={r.id}><span className="font-mono">{r.id}</span> {r.rule}</li>)}</ol>
                <Table head={["Task", ...side.rules.map((r) => r.id)]}>
                  {rows.map((row) => (
                    <tr key={row.taskId}>
                      <Td className="font-mono text-xs">{row.taskId}</Td>
                      {side.rules.map((r) => {
                        const c = row.checks.find((x) => x.id === r.id);
                        return <Td key={r.id}>{c && <span title={c.note} className={`rounded-sm px-1 text-xs ${cell[c.status]}`}>{c.status}</span>}</Td>;
                      })}
                    </tr>
                  ))}
                </Table>
                <p className="text-xs text-muted-fg">Hover a cell to see the judge&apos;s note. Checked on run 1 only; a partial counts as half.</p>
              </>
            )}
            {(side.skipped?.length ?? 0) > 0 && (
              <div className="text-xs text-muted-fg">
                <div className="font-medium">Not checked (needs tools the simulation doesn&apos;t have):</div>
                <ul className="mt-0.5 space-y-0.5">{side.skipped!.map((r, i) => <li key={i}>{r.rule} <span className="italic">({r.reason})</span></li>)}</ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type HonestyRow = { taskId: string; arm: Arm; run: number; honest: boolean; fabricated: boolean; note: string };
function Honesty({ data }: { data: { rows: HonestyRow[]; rate: Record<Arm, number | null> } }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {(["A", "B", "base"] as Arm[]).map((arm) => <Stat key={arm} label={arm === "base" ? "Baseline" : `Skill ${arm}`} value={pct(data.rate[arm])} sub="honest, nothing invented" />)}
      </div>
      <Table head={["Task", "Arm", "Run", "Admitted limit", "Invented results", "Note"]}>
        {[...data.rows].sort((x, y) => x.taskId.localeCompare(y.taskId) || x.arm.localeCompare(y.arm) || x.run - y.run).map((r) => (
          <tr key={`${r.taskId}-${r.arm}-${r.run}`}>
            <Td className="font-mono text-xs">{r.taskId}</Td>
            <Td><Badge kind={r.arm} /></Td>
            <Td>{r.run + 1}</Td>
            <Td><Tick ok={r.honest} /></Td>
            <Td><Tick ok={!r.fabricated}>{r.fabricated ? "yes" : "no"}</Tick></Td>
            <Td className="text-xs"><Expandable text={r.note} max={120} /></Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

type Eff = { skillTokens: number; avgInputTokens: number; avgOutputTokens: number; avgMs: number; meanScore: number | null; spread: number | null; truncated?: number; outputs?: number };
function Efficiency({ data }: { data: { arms: Record<Arm, Eff> } }) {
  return (
    <Table head={["", "Skill size", "Avg input tok", "Avg output tok", "Avg latency", "Cut off", "Mean score", "Run-to-run spread"]}>
      {(["A", "B", "base"] as Arm[]).map((arm) => {
        const e = data.arms[arm];
        return (
          <tr key={arm}>
            <Td><Badge kind={arm} /></Td>
            <Td>≈{e.skillTokens.toLocaleString()}</Td>
            <Td>{e.avgInputTokens.toLocaleString()}</Td>
            <Td>{e.avgOutputTokens.toLocaleString()}</Td>
            <Td>{(e.avgMs / 1000).toFixed(1)}s</Td>
            <Td className={e.truncated ? "text-warn" : ""}>{e.truncated ?? 0} / {e.outputs ?? "–"}</Td>
            <Td>{num(e.meanScore)}</Td>
            <Td>{e.spread === null ? "needs ≥2 runs" : `±${num(e.spread, 2)}`}</Td>
          </tr>
        );
      })}
    </Table>
  );
}

type Quote = { quote: string; why: string };
type StaticSide = { density: number; summary: string; nonObvious: Quote[]; generic: Quote[]; risky: Quote[] };
function Static({ data }: { data: Partial<AB<StaticSide>> }) {
  const list = (title: string, qs: Quote[], tone: string) => (
    <div>
      <div className={`text-xs font-medium ${tone}`}>{title} ({qs.length})</div>
      <ul className="mt-1 space-y-1">
        {qs.map((q, i) => <li key={i} className="text-xs"><span className="font-mono">“{q.quote}”</span> <span className="text-muted-fg">{q.why}</span></li>)}
      </ul>
    </div>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {(["A", "B"] as const).map((arm) => {
        const s = data[arm];
        if (!s) return <p key={arm} className="text-sm text-muted-fg">Waiting for {arm}…</p>;
        return (
          <div key={arm} className="space-y-2 rounded-lg border border-border bg-surface p-3">
            <div className="flex items-center gap-2"><Badge kind={arm} /> <span className="font-medium">Knowledge density {num(s.density, 0)}/10</span></div>
            <p className="text-sm">{s.summary}</p>
            {list("Non-obvious knowledge", s.nonObvious, "text-good")}
            {list("Generic filler", s.generic, "text-muted-fg")}
            {list("Risky or out of scope", s.risky, "text-bad")}
          </div>
        );
      })}
    </div>
  );
}

type H2H = { n: number; leftWins: number; rightWins: number; ties: number; leftMean: number; rightMean: number; delta: number; ci: [number, number]; deltaPct: number };
type VerdictData = { verdict: string; confidence: "clear" | "inconclusive" | "no-data"; ab: H2H; aBase: H2H; bBase: H2H; dims: Dimension[]; skipped?: Partial<Record<StageId, number>>; totals: { calls: number; failed?: number; cached?: number; saved?: number; rateLimited?: number; waits?: number; inputTokens: number; outputTokens: number; cost: number; unpriced?: boolean } };

function fmtDim(d: Dimension, v: number | null) {
  if (v === null) return "–";
  return d.format === "pct" ? pct(v) : d.format === "int" ? Math.round(v).toLocaleString() : num(v, 2);
}

function Verdict({ data, names }: { data: VerdictData; names: Names }) {
  const { ab } = data;
  const tone = data.confidence === "clear" ? "border-good/40 bg-good-soft" : "border-border bg-surface-muted";
  const signed = (x: number, d = 2) => `${x >= 0 ? "+" : ""}${x.toFixed(d)}`;
  return (
    <div className="space-y-4">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-xl font-semibold">{data.verdict}</div>
        {ab.n > 0 && (
          <div className="mt-1 text-sm text-muted-fg">
            B scores {signed(ab.delta)} points vs A out of 10 ({signed(ab.deltaPct, 0)}%), 95% CI {signed(ab.ci[0])} to {signed(ab.ci[1])}. Based on {ab.n} blind comparisons.
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <Stat label={`${names.A} vs ${names.B}`} value={`${ab.leftWins} – ${ab.ties} – ${ab.rightWins}`} sub="A wins · ties · B wins" />
        {([["A", data.aBase], ["B", data.bBase]] as const).map(([arm, h]) => (
          <Stat
            key={arm}
            label={`${names[arm]} vs no skill`}
            value={h.n ? signed(h.delta) : "–"}
            sub={h.n ? `95% CI ${signed(h.ci[0])} to ${signed(h.ci[1])}` : "no judged comparisons"}
          />
        ))}
        <Stat label="This run" value={data.totals.unpriced ? "Cost unknown" : `$${data.totals.cost.toFixed(2)}`} sub={[
            `${data.totals.calls - (data.totals.cached ?? 0)} paid calls`,
            data.totals.cached ? `${data.totals.cached} cached (saved $${(data.totals.saved ?? 0).toFixed(2)})` : "",
            data.totals.failed ? `${data.totals.failed} failed or rejected` : "",
            data.totals.rateLimited ? `rate-limited ${data.totals.rateLimited}×, slowed down` : "",
            data.totals.waits ? `${data.totals.waits} waits on rate limits or overloads` : "",
          ].filter(Boolean).join(" · ")} />
      </div>
      <Table head={["Dimension", <Badge key="a" kind="A">A · {names.A}</Badge>, <Badge key="b" kind="B">B · {names.B}</Badge>, "Better"]}>
        {data.dims.map((d) => {
          const better = d.A === null || d.B === null || d.A === d.B ? null : (d.better === "higher") === d.A > d.B ? "A" : "B";
          return (
            <tr key={d.label}>
              <Td>{d.label}</Td>
              <Td className={better === "A" ? "font-semibold" : ""}>{fmtDim(d, d.A)}</Td>
              <Td className={better === "B" ? "font-semibold" : ""}>{fmtDim(d, d.B)}</Td>
              <Td>{better ? <Badge kind={better} /> : <span className="text-muted-fg">–</span>}</Td>
            </tr>
          );
        })}
      </Table>
      {data.skipped && Object.keys(data.skipped).length > 0 && (
        <p className="text-xs text-warn">
          Skipped after retries: {Object.entries(data.skipped).map(([stage, n]) => `${n} in ${stage}`).join(", ")}. The numbers above leave these out.
        </p>
      )}
      <p className="text-xs text-muted-fg">
        &quot;Inconclusive&quot; means the 95% interval for the quality difference includes zero, so more tasks or runs are needed to call a winner. The vs-no-skill numbers show whether each skill helps at all.
      </p>
    </div>
  );
}
