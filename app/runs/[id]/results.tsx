"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fixes, headline, insights, sideNames, taskEvidence, type Fix, type Insight, type TaskEvidence, type Tone } from "@/lib/insights";
import type { RunRecord, RunSummary } from "@/lib/types";
import { StageCards } from "../../components/stage-cards";
import { Expandable } from "../../components/ui";
import { Accordion, AccordionItem } from "../../ui/accordion";
import { AnimatedNumber } from "../../ui/animated-number";
import { MetaChip, MonoLabel, SideBadge, SideDot, ToneBadge, type ToneKind } from "../../ui/badge";
import { Button, ButtonLink } from "../../ui/button";
import { ArrowLeft, ArrowRight, Check, Code, Dot, Pencil, Rerun, Sliders, Warning } from "../../ui/icons";
import { springSoft } from "../../ui/motion";
import { RevealUp, Stagger, StaggerItem } from "../../ui/reveal";
import { SectionHeader } from "../../ui/section-header";
import { SegmentedControl } from "../../ui/segmented-control";
import { StageReveal } from "../../ui/stage-reveal";
import { WinBar } from "../../ui/win-bar";

type Side = "A" | "B";
type Filter = "all" | "A" | "B" | "tie" | "none";
type VerdictData = { confidence?: string; ab?: { delta: number; n: number; leftWins: number; rightWins: number; ties: number; ci?: [number, number] }; totals?: { cost: number; unpriced?: boolean } };

const TONE_BADGE: Record<Tone, ToneKind> = { good: "good", bad: "bad", neutral: "neutral" };

export function Results() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  // `mine` is false when the run was opened from someone else's shared link.
  const [run, setRun] = useState<(RunRecord & { mine: boolean }) | null | undefined>(undefined);
  const [previous, setPrevious] = useState<RunSummary | null>(null);
  const [dev, setDev] = useState(false);
  const [editing, setEditing] = useState(false);
  const [openTask, setOpenTask] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/runs/${encodeURIComponent(id)}`);
      const r = res.ok ? ((await res.json()) as RunRecord & { mine: boolean }) : null;
      setRun(r);
      if (!r?.mine) return;
      const { runs } = (await (await fetch("/api/runs")).json()) as { runs: RunSummary[] };
      setPrevious(runs.find((s) => s.aFile === r.skills.A.file && s.bFile === r.skills.B.file && s.createdAt < r.createdAt) ?? null);
    })();
  }, [id]);

  if (run === undefined)
    return (
      <main className="container-page flex-1 space-y-6 py-10 lg:py-14" aria-busy>
        <div className="h-4 w-40 rounded-sm bg-surface-muted animate-skeleton" />
        <div className="h-12 w-3/4 max-w-2xl rounded-md bg-surface-muted animate-skeleton" />
        <div className="h-72 rounded-2xl bg-surface-muted/70 animate-skeleton" />
        <span className="sr-only">Loading…</span>
      </main>
    );
  if (run === null)
    return (
      <main className="container-page flex-1 space-y-4 py-14">
        <p className="text-lead">That comparison wasn&apos;t found.</p>
        <ButtonLink href="/" transitionTypes={["nav-back"]} variant="outline" iconStart={<ArrowLeft />}>
          Back to all comparisons
        </ButtonLink>
      </main>
    );

  const names = sideNames(run);
  const head = headline(run);
  const why = insights(run);
  const fix = fixes(run);
  const evidence = taskEvidence(run);
  const verdict = run.results.verdict as VerdictData | undefined;
  const rerun = () => router.push(`/new?from=${encodeURIComponent(run.id)}&autostart=1`, { transitionTypes: ["nav-forward"] });
  const openRow = (t: string) => {
    setFilter("all");
    setOpenTask(t);
  };

  const matches = (e: TaskEvidence, f: Filter) => (f === "all" ? true : f === "none" ? e.runs.length === 0 : e.runs.some((r) => r.outcome === f));
  const shown = evidence.filter((e) => matches(e, filter));
  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: evidence.length },
    { value: "A", label: "A won", count: evidence.filter((e) => matches(e, "A")).length },
    { value: "B", label: "B won", count: evidence.filter((e) => matches(e, "B")).length },
    { value: "tie", label: "Ties", count: evidence.filter((e) => matches(e, "tie")).length },
  ];
  const unjudged = evidence.filter((e) => matches(e, "none")).length;
  if (unjudged) filters.push({ value: "none", label: "Not judged", count: unjudged });

  return (
    <main className="container-page flex-1 py-8 lg:py-12">
      <ButtonLink href="/" transitionTypes={["nav-back"]} variant="ghost" size="sm" iconStart={<ArrowLeft />} className="-ml-2.5">
        All comparisons
      </ButtonLink>

      <RevealUp className="mt-6 space-y-4">
        <MonoLabel className="block">[ Comparison · {run.tasks.length} tests ]</MonoLabel>
        <h1 className="flex flex-wrap items-center gap-x-3 gap-y-2 text-h1 font-semibold">
          <span className="flex min-w-0 items-center gap-2.5"><SideBadge kind="A" className="h-6 min-w-6 text-xs" /><span className="min-w-0 [overflow-wrap:anywhere]">{names.A}</span></span>
          <span className="text-muted-fg">vs</span>
          <span className="flex min-w-0 items-center gap-2.5"><SideBadge kind="B" className="h-6 min-w-6 text-xs" /><span className="min-w-0 [overflow-wrap:anywhere]">{names.B}</span></span>
        </h1>
        <div className="flex flex-wrap gap-2">
          <MetaChip>{new Date(run.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</MetaChip>
          {run.durationMs != null && <MetaChip>took {Math.round(run.durationMs / 60000) || "<1"} min</MetaChip>}
          {verdict?.totals && !verdict.totals.unpriced && <MetaChip>cost ${verdict.totals.cost.toFixed(2)}</MetaChip>}
          <MetaChip>{run.tasks.length} tests</MetaChip>
        </div>
        <p className="max-w-3xl text-[15px] text-muted-fg">
          <span className="font-medium text-fg">Job:</span> {run.target}
        </p>
      </RevealUp>

      {/* The answer: verdict reveal (demoStageReveal) + number roll on the score gap */}
      <StageReveal className="mt-10" label="Verdict">
        <section aria-labelledby="verdict" className="grid gap-8 rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(260px,340px)] lg:gap-12 lg:p-10">
          <div className="min-w-0 space-y-5">
            <ToneBadge tone={TONE_BADGE[head.tone]}>
              {head.tone === "good" ? <Check /> : head.tone === "bad" ? <Warning /> : <Dot />}
              {verdict?.confidence === "clear" ? "Clear verdict" : verdict?.confidence === "inconclusive" ? "Inconclusive" : "No verdict"}
            </ToneBadge>
            <h2 id="verdict" className="text-verdict [overflow-wrap:anywhere]">
              <VerdictTitle title={head.title} names={names} winner={winnerOf(verdict)} />
            </h2>
            <p className="max-w-2xl text-lead text-muted-fg">{head.sub}</p>
            {head.baseline.length > 0 && (
              <ul className="space-y-1.5 text-[15px]">
                {head.baseline.map((l) => (
                  <li key={l} className="flex gap-2">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-fg" />
                    {l}
                  </li>
                ))}
              </ul>
            )}
            {previous?.delta != null && verdict?.ab?.n ? (
              <p className="text-sm text-muted-fg">
                Last run of this pair ({new Date(previous.createdAt).toLocaleDateString()}): B {signed(previous.delta)} points vs A. This run: B {signed(verdict.ab.delta)}.{" "}
                <Link href={`/runs/${previous.id}`} className="font-medium text-fg underline decoration-accent-strong decoration-2 underline-offset-4">
                  See it
                </Link>
              </p>
            ) : null}
          </div>
          {verdict?.ab && verdict.ab.n > 0 && <ScorePanel ab={verdict.ab} names={names} />}
        </section>
      </StageReveal>

      {!run.mine ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <ButtonLink href="/new" transitionTypes={["nav-forward"]} variant="accent" iconEnd={<ArrowRight />}>
            Start your own comparison
          </ButtonLink>
          <span className="text-sm text-muted-fg">This comparison was shared with you.</span>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setEditing((x) => !x)} aria-expanded={editing} iconStart={<Pencil />}>
            {editing ? "Close editor" : "Edit skills & rerun"}
          </Button>
          <Button variant="outline" onClick={rerun} iconStart={<Rerun />}>
            Run again
          </Button>
          <ButtonLink href={`/new?from=${encodeURIComponent(run.id)}`} transitionTypes={["nav-forward"]} variant="outline" iconStart={<Sliders />}>
            Change skills or job
          </ButtonLink>
        </div>
      )}
      <AnimatePresence initial={false}>
        {editing && (
          <motion.div key="editor" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={springSoft} className="mt-6">
            <Editor run={run} onSaved={rerun} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Why */}
      {why.length > 0 && (
        <section className="mt-20 space-y-8 lg:mt-28">
          <SectionHeader index="01 / Why" title="Why" count={why.length} lead="What drove the result, in plain language. Test IDs jump to the evidence below." />
          <Stagger className="grid gap-3 md:grid-cols-2">
            {why.map((i, k) => (
              <StaggerItem key={i.title} i={k}>
                <InsightCard insight={i} onTask={openRow} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* What to fix */}
      <section className="mt-20 space-y-8 lg:mt-28">
        <SectionHeader index="02 / Fixes" title="How to improve each skill" />
        <div className="grid gap-8 md:grid-cols-2 md:gap-6">
          {(["A", "B"] as const).map((side) => (
            <div key={side} className="min-w-0 space-y-3">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <SideBadge kind={side} />
                <span className="min-w-0 truncate font-semibold">{names[side]}</span>
                <span className="ml-auto font-mono text-xs tabular-nums text-muted-fg">{Math.min(8, fix[side].length)} fixes</span>
              </div>
              {fix[side].length === 0 ? (
                <p className="rounded-xl border border-dashed border-border-strong px-4 py-6 text-sm text-muted-fg">Nothing obvious to fix from this run.</p>
              ) : (
                <Stagger as="ul" className="space-y-2">
                  {fix[side].slice(0, 8).map((f, i) => (
                    <StaggerItem key={i} i={i} as="li">
                      <FixItem fix={f} side={side} />
                    </StaggerItem>
                  ))}
                </Stagger>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Evidence */}
      <section className="mt-20 space-y-6 lg:mt-28">
        <SectionHeader index="03 / Evidence" title="Every test, A vs B" count={evidence.length} lead="Open a row to read both answers side by side, with the judge's reasoning." />
        <SegmentedControl label="Filter tests" value={filter} onChange={setFilter} options={filters} />
        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-strong px-4 py-6 text-sm text-muted-fg">No tests match this filter.</p>
        ) : (
          <Accordion>
            {shown.map((e) => (
              <TaskRow key={e.task.id} e={e} open={openTask === e.task.id} toggle={() => setOpenTask(openTask === e.task.id ? null : e.task.id)} />
            ))}
          </Accordion>
        )}
      </section>

      {/* Developer view */}
      <section className="mt-20 space-y-6 lg:mt-28">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-8">
          <div>
            <div className="caption-mono text-muted-fg">04 / Developer</div>
            <p className="mt-1 text-sm text-muted-fg">Every stage, prompt and API call behind this result.</p>
          </div>
          <Button variant="outline" onClick={() => setDev((x) => !x)} aria-expanded={dev} iconStart={<Code />}>
            {dev ? "Hide" : "Show"} developer view
          </Button>
        </div>
        {dev && <StageCards stages={run.stages} data={run.results} calls={run.calls} names={names} />}
      </section>
    </main>
  );
}

const signed = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(1)}`;

function winnerOf(v?: VerdictData): Side | null {
  if (v?.confidence !== "clear" || !v.ab) return null;
  return v.ab.delta > 0 ? "B" : "A";
}

/** Highlights the winning skill's name with the accent marker. */
function VerdictTitle({ title, names, winner }: { title: string; names: Record<Side, string>; winner: Side | null }) {
  const reduce = useReducedMotion();
  if (winner && title.startsWith(names[winner])) {
    return (
      <>
        <motion.mark
          className="box-decoration-clone rounded-sm bg-accent px-1.5 text-on-accent [background-repeat:no-repeat]"
          initial={reduce ? false : { backgroundSize: "0% 100%" }}
          animate={{ backgroundSize: "100% 100%" }}
          transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1], delay: 0.45 }}
          style={{ backgroundImage: "linear-gradient(var(--accent), var(--accent))", backgroundColor: "transparent" }}
        >
          {names[winner]}
        </motion.mark>
        {title.slice(names[winner].length)}
      </>
    );
  }
  return <>{title}</>;
}

function ScorePanel({ ab, names }: { ab: NonNullable<VerdictData["ab"]>; names: Record<Side, string> }) {
  const lead: Side = ab.delta >= 0 ? "B" : "A";
  return (
    <div className="flex flex-col justify-between gap-6 rounded-xl bg-surface-muted/70 p-5 sm:p-6">
      <div>
        <div className="caption-mono text-muted-fg">Score gap · out of 10</div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-[clamp(3rem,8vw,4.5rem)] font-semibold leading-none tracking-[-0.04em]">
            <AnimatedNumber value={Math.abs(ab.delta)} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} prefix={ab.delta === 0 ? "" : "+"} label="Score gap" />
          </span>
          <span className="text-sm text-muted-fg">pts</span>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-fg">
          <SideDot kind={lead} />
          <span className="min-w-0 truncate">in favour of {names[lead]}</span>
        </p>
        {ab.ci && <p className="mt-1 font-mono text-xs tabular-nums text-muted-fg">95% CI {signed(ab.ci[0])} to {signed(ab.ci[1])} (B − A)</p>}
      </div>
      <div className="space-y-3">
        <WinBar wins={{ A: ab.leftWins, B: ab.rightWins, tie: ab.ties }} names={names} />
        <dl className="grid grid-cols-3 gap-2 text-sm">
          {[
            { k: "A wins", v: ab.leftWins, dot: "bg-a-line" },
            { k: "Ties", v: ab.ties, dot: "bg-border-strong" },
            { k: "B wins", v: ab.rightWins, dot: "bg-b-line" },
          ].map((s) => (
            <div key={s.k} className="flex flex-col-reverse gap-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted-fg"><span aria-hidden className={`size-2 rounded-[2px] ${s.dot}`} />{s.k}</dt>
              <dd className="text-xl font-semibold tabular-nums"><AnimatedNumber value={s.v} duration={1400} /></dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-fg">{ab.n} blind head-to-head comparisons</p>
      </div>
    </div>
  );
}

function InsightCard({ insight, onTask }: { insight: Insight; onTask: (id: string) => void }) {
  const icon = insight.tone === "good" ? <Check className="text-good" /> : insight.tone === "bad" ? <Warning className="text-bad" /> : <Dot className="text-muted-fg" />;
  return (
    <div className={`h-full rounded-xl border bg-surface p-4 sm:p-5 ${insight.tone === "bad" ? "border-bad/25" : insight.tone === "good" ? "border-good/25" : "border-border"}`}>
      <div className="flex items-start gap-2.5">
        <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md ${insight.tone === "good" ? "bg-good-soft" : insight.tone === "bad" ? "bg-bad-soft" : "bg-surface-muted"}`}>{icon}</span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            {insight.side && <SideBadge kind={insight.side} />}
            <span>{insight.title}</span>
          </div>
          <p className="text-sm text-muted-fg">{insight.detail}</p>
          {insight.tasks && insight.tasks.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {insight.tasks.map((t) => (
                <a key={t} href={`#task-${t}`} onClick={() => onTask(t)} className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-fg underline decoration-border-strong underline-offset-2 transition-colors duration-150 hover:bg-accent hover:text-on-accent hover:decoration-transparent">
                  {t}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FixItem({ fix, side }: { fix: Fix; side: Side }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[15px] font-medium">{fix.title}</div>
      {fix.quote && <blockquote className={`mt-2 border-l-2 pl-3 font-mono text-xs leading-relaxed text-muted-fg break-words ${side === "A" ? "border-a-line" : "border-b-line"}`}>{fix.quote}</blockquote>}
      <p className="mt-2 text-sm text-muted-fg">{fix.detail}</p>
    </div>
  );
}

function OutcomeBadge({ outcome }: { outcome: TaskEvidence["runs"][number]["outcome"] }) {
  return <SideBadge kind={outcome}>{outcome === "tie" ? "tie" : `${outcome} wins`}</SideBadge>;
}

function ScoreBars({ scores }: { scores: { A?: number; B?: number } }) {
  return (
    <div className="grid w-full max-w-xs gap-1">
      {(["A", "B"] as const).map((s) => (
        <div key={s} className="flex items-center gap-2 text-xs">
          <span className="w-3 font-mono font-semibold text-muted-fg">{s}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-border">
            <div className={`h-full rounded-sm ${s === "A" ? "bg-a-line" : "bg-b-line"}`} style={{ width: `${((scores[s] ?? 0) / 10) * 100}%` }} />
          </div>
          <span className="w-8 text-right font-mono tabular-nums">{scores[s]?.toFixed(1) ?? "–"}</span>
        </div>
      ))}
    </div>
  );
}

function TaskRow({ e, open, toggle }: { e: TaskEvidence; open: boolean; toggle: () => void }) {
  return (
    <AccordionItem
      id={`task-${e.task.id}`}
      open={open}
      onToggle={toggle}
      level={3}
      title={
        <span className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
          <span className="w-24 shrink-0 font-mono text-xs text-muted-fg">{e.task.id}</span>
          <span className={`min-w-0 flex-1 text-sm ${open ? "" : "truncate"}`}>{e.task.prompt}</span>
        </span>
      }
      meta={
        <span className="hidden shrink-0 gap-1 sm:flex">
          {e.runs.length === 0 ? <span className="text-xs text-muted-fg">not judged</span> : e.runs.map((r) => <OutcomeBadge key={r.run} outcome={r.outcome} />)}
        </span>
      }
    >
      <div className="space-y-6 px-4 pb-6 pt-2">
        <div className="flex gap-1 sm:hidden">{e.runs.length === 0 ? <span className="text-xs text-muted-fg">not judged</span> : e.runs.map((r) => <OutcomeBadge key={r.run} outcome={r.outcome} />)}</div>
        <div className="space-y-1.5">
          <div className="caption-mono text-muted-fg">Request</div>
          <Expandable text={e.task.prompt} max={600} />
          <p className="text-sm text-muted-fg">What it tests: {e.task.why}</p>
        </div>
        {e.runs.map((r) => (
          <div key={r.run} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="caption-mono text-muted-fg">Judge, run {r.run + 1} · out of 10</div>
              <OutcomeBadge outcome={r.outcome} />
            </div>
            <ScoreBars scores={r.scores} />
            <div className="space-y-2 text-muted-fg">
              {r.reasoning.map((t, i) => (
                <Expandable key={i} text={t} max={300} />
              ))}
            </div>
          </div>
        ))}
        <div className="grid gap-3 lg:grid-cols-2">
          {(["A", "B"] as const).map((side) => (
            <div key={side} className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
              <div className={`flex items-center gap-2 border-b border-border px-3 py-2 text-xs font-medium ${side === "A" ? "bg-a-soft" : "bg-b-soft"}`}>
                <SideBadge kind={side} />
                <span className={side === "A" ? "text-a" : "text-b"}>answer</span>
                {e.outputs[side]?.truncated && <span className="ml-auto rounded-sm bg-warn-soft px-1.5 py-0.5 text-warn">cut off</span>}
              </div>
              <div className="max-h-[32rem] overflow-auto bg-surface-sunk p-3">
                <Expandable text={e.outputs[side]?.text ?? "(missing)"} max={4000} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AccordionItem>
  );
}

function Editor({ run, onSaved }: { run: RunRecord; onSaved: () => void }) {
  const [text, setText] = useState<Record<"A" | "B", string>>({ A: run.skills.A.raw, B: run.skills.B.raw });
  const [original, setOriginal] = useState<Record<"A" | "B", string>>({ A: run.skills.A.raw, B: run.skills.B.raw });
  const [saving, setSaving] = useState(false);

  // Edit the saved skills as they are now, which may be newer than this run.
  useEffect(() => {
    fetch("/api/skills")
      .then((r) => r.json())
      .then((j: { skills: { name: string; content: string }[] }) => {
        const current = { A: j.skills.find((s) => s.name === run.skills.A.file)?.content ?? run.skills.A.raw, B: j.skills.find((s) => s.name === run.skills.B.file)?.content ?? run.skills.B.raw };
        setText(current);
        setOriginal(current);
      });
  }, [run]);

  async function save() {
    setSaving(true);
    for (const side of ["A", "B"] as const) {
      if (text[side] === original[side]) continue;
      await fetch("/api/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: run.skills[side].file, content: text[side] }) });
    }
    onSaved();
  }

  const changed = text.A !== original.A || text.B !== original.B;
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-6" aria-label="Edit skills">
      <p className="max-w-3xl text-sm text-muted-fg">
        Edit either file and rerun with the same tests. Unchanged work comes from the cache, so only the edited skill is rerun and rejudged.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {(["A", "B"] as const).map((side) => (
          <label key={side} className="min-w-0 space-y-2">
            <span className="flex flex-wrap items-center gap-2 text-xs text-muted-fg">
              <SideBadge kind={side} />
              <span className="font-mono">{run.skills[side].file}</span>
              {text[side] !== original[side] && <span className="rounded-sm bg-accent px-1.5 py-0.5 font-medium text-on-accent">edited</span>}
            </span>
            <textarea
              value={text[side]}
              onChange={(e) => setText((t) => ({ ...t, [side]: e.target.value }))}
              rows={18}
              className="block w-full rounded-xl border border-input bg-surface-sunk p-3 font-mono text-xs leading-relaxed text-fg outline-none focus:border-border-strong focus:ring-2 focus:ring-ring/30"
            />
          </label>
        ))}
      </div>
      <Button variant="accent" onClick={save} disabled={!changed || saving} loading={saving} loadingLabel="Saving…" iconEnd={saving ? undefined : <ArrowRight />}>
        Save &amp; rerun
      </Button>
    </section>
  );
}
