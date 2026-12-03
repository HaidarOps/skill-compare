"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { parseSkill } from "@/lib/skill";
import type { Output } from "@/lib/stages/context";
import type { TriggerRow } from "@/lib/stages/trigger";
import { callCost, DEFAULT_SETTINGS, isPriced, runsFor, type RunRecord, type StageId, type StageState, type Task } from "@/lib/types";
import { StageCards } from "../components/stage-cards";
import { useRun } from "../components/use-run";
import { MetaChip, MonoLabel, SideBadge, SideDot } from "../ui/badge";
import { Button } from "../ui/button";
import { ArrowRight, Sparkle, Stop, Upload, Warning } from "../ui/icons";
import { springSnappy, springSoft } from "../ui/motion";
import { RevealUp } from "../ui/reveal";
import { SceneStage } from "../ui/scene-stage";
import { Scramble } from "../ui/scramble";
import { Divider } from "../ui/section-header";
import { ProgressBar, Stepper, type StepStatus } from "../ui/stepper";

/** `example` marks the shared example skills every visitor gets. */
type SkillFile = { name: string; content: string; example?: boolean };
type Status = StageState["status"] | "pending";

const STEPS: { label: string; stages: StageId[] }[] = [
  { label: "Write test requests", stages: ["parse", "tasks"] },
  { label: "Check when each skill gets loaded", stages: ["trigger"] },
  { label: "Run both skills, and no skill", stages: ["execute"] },
  { label: "Judge the answers blind", stages: ["judge"] },
  { label: "Check rules, honesty and the files themselves", stages: ["rules", "honesty", "static", "efficiency"] },
  { label: "Verdict", stages: ["verdict"] },
];

function stepStatus(ids: StageId[], stages: Partial<Record<StageId, StageState>>): Status {
  const st = ids.map((id) => stages[id]?.status);
  if (st.includes("error")) return "error";
  if (st.every((s) => s === "done")) return "done";
  if (st.some((s) => s === "running" || s === "done")) return "running";
  return "pending";
}

/** Every comparison uses the same settings; the server enforces them too. */
const TEST_COUNT = DEFAULT_SETTINGS.core + DEFAULT_SETTINGS.nearMiss + DEFAULT_SETTINGS.edge + DEFAULT_SETTINGS.impossible;

export function NewComparison() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from");
  const autostart = params.get("autostart") === "1";

  const [skills, setSkills] = useState<SkillFile[]>([]);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [target, setTarget] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [flash, setFlash] = useState(0);
  const run = useRun();
  const started = useRef(false);

  async function loadSkills() {
    const json = (await (await fetch("/api/skills")).json()) as { skills: SkillFile[] };
    setSkills(json.skills);
    return json.skills;
  }

  // Load the saved skills, and prefill from an earlier run when coming from its results page.
  useEffect(() => {
    (async () => {
      const list = await loadSkills();
      if (from) {
        const res = await fetch(`/api/runs/${encodeURIComponent(from)}`);
        if (res.ok) {
          const prev = (await res.json()) as RunRecord;
          setA(prev.skills.A.file);
          setB(prev.skills.B.file);
          setTarget(prev.target);
          if (autostart && !started.current) {
            started.current = true;
            run.start({ a: prev.skills.A.file, b: prev.skills.B.file, target: prev.target });
          }
          return;
        }
      }
      // Prefer the visitor's own skills, then the examples.
      const pick = [...list.filter((s) => !s.example), ...list.filter((s) => s.example)];
      setA((cur) => cur || pick[0]?.name || "");
      setB((cur) => cur || pick[1]?.name || pick[0]?.name || "");
    })();
    // Runs once on mount; `run.start` only uses state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (run.runId) router.push(`/runs/${run.runId}`, { transitionTypes: ["nav-forward"] });
  }, [run.runId, router]);

  useEffect(() => {
    if (run.phase !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [run.phase]);

  async function upload(side: "a" | "b", file: File) {
    const res = await fetch("/api/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: file.name, content: await file.text() }) });
    const json = (await res.json()) as { name: string };
    await loadSkills();
    (side === "a" ? setA : setB)(json.name);
  }

  async function suggest() {
    setSuggesting(true);
    setNote(null);
    try {
      const res = await fetch("/api/suggest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a, b }) });
      const json = (await res.json()) as { job?: string; error?: string };
      if (json.job) {
        setTarget(json.job);
        setFlash((n) => n + 1);
      }
      else setNote(json.error ?? "Couldn't suggest a description.");
    } finally {
      setSuggesting(false);
    }
  }

  const fileA = skills.find((s) => s.name === a);
  const fileB = skills.find((s) => s.name === b);
  const nameA = fileA ? parseSkill(a, fileA.content).name : a || "A";
  const nameB = fileB ? parseSkill(b, fileB.content).name : b || "B";
  const names = nameA === nameB ? { A: a, B: b } : { A: nameA, B: nameB };

  if (run.phase === "running" || (run.phase === "done" && run.runId)) {
    return <Progress run={run} names={names} now={now} showDetails={showDetails} setShowDetails={setShowDetails} />;
  }

  const canRun = !!a && !!b && !!target.trim();

  return (
    <main className="container-page flex-1 py-10 lg:py-14">
      <RevealUp className="max-w-3xl space-y-3">
        <MonoLabel>[ Setup · 2 steps ]</MonoLabel>
        <h1 className="text-h1 font-semibold">New comparison</h1>
        <p className="text-lead text-muted-fg">Pick two skills and describe the job they both claim to do.</p>
      </RevealUp>

      {run.phase === "error" && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={springSoft} role="alert" className="mt-8 flex flex-wrap items-start gap-3 rounded-xl border border-bad/30 bg-bad-soft p-4 text-sm text-bad">
          <Warning className="mt-0.5" />
          <p className="min-w-0 flex-1">The run didn&apos;t finish: {run.error}</p>
          <button onClick={() => setShowDetails((x) => !x)} className="font-medium underline underline-offset-2">
            {showDetails ? "Hide" : "Show"} details
          </button>
        </motion.div>
      )}
      {run.phase === "error" && showDetails && (
        <div className="mt-6">
          <StageCards stages={run.stages} data={run.data} calls={run.calls} names={names} />
        </div>
      )}

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
        <div className="min-w-0 space-y-12">
          <Step index="01" title="The two skills" lead="Pick a saved skill, upload one, or drag a .md file onto a card.">
            <div className="grid gap-4 md:grid-cols-2">
              {(["a", "b"] as const).map((side) => (
                <SkillPicker
                  key={side}
                  side={side}
                  value={side === "a" ? a : b}
                  file={side === "a" ? fileA : fileB}
                  skills={skills}
                  onChange={side === "a" ? setA : setB}
                  onUpload={(f) => upload(side, f)}
                />
              ))}
            </div>
          </Step>

          <Divider />

          <Step
            index="02"
            title="The job both claim to do"
            action={
              <Button variant="ghost" size="sm" onClick={suggest} disabled={!a || !b || suggesting} loading={suggesting} loadingLabel="Writing…" iconStart={<Sparkle />}>
                Suggest from the two skills
              </Button>
            }
          >
            <textarea
              key={flash}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              rows={4}
              aria-label="The job both skills claim to do"
              className={`block w-full resize-y rounded-xl border border-input bg-surface p-4 text-[15px] leading-relaxed text-fg shadow-none outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-fg focus:border-border-strong focus:ring-2 focus:ring-ring/30 ${flash ? "animate-field-flash" : ""}`}
              placeholder="e.g. Review a code snippet or diff for bugs and give the author clear, actionable feedback."
            />
            <p className="text-sm text-muted-fg">The test requests are written from this text only, never from either skill, so neither gets an advantage.</p>
            {note && <p className="text-sm text-bad">{note}</p>}
          </Step>

        </div>

        {/* Run summary: sticky on desktop, at the end of the flow on mobile */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-5 rounded-2xl border border-border bg-surface p-5">
            <MonoLabel className="block">[ Ready to run ]</MonoLabel>
            <dl className="space-y-3 text-sm">
              {(["A", "B"] as const).map((side) => (
                <div key={side} className="flex items-center gap-3">
                  <SideBadge kind={side} />
                  <dd className="min-w-0 flex-1 truncate font-medium">{(side === "A" ? a : b) ? names[side] : <span className="text-muted-fg">Not picked</span>}</dd>
                  <dt className="sr-only">Skill {side}</dt>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-muted-fg">
                <dt>Test requests</dt>
                <dd className="font-mono tabular-nums text-fg">{TEST_COUNT}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 text-muted-fg">
                <dt>Takes about</dt>
                <dd className="font-medium text-fg">2 minutes</dd>
              </div>
            </dl>
            <Button variant="accent" size="lg" className="w-full" onClick={() => run.start({ a, b, target })} disabled={!canRun} iconEnd={<ArrowRight />}>
              Run comparison
            </Button>
            {!target.trim() && a && b && <p className="text-xs text-muted-fg">Describe the job in step 02 to enable the run.</p>}
            {a && a === b && (
              <p className="flex gap-2 text-xs text-warn">
                <Warning className="mt-px shrink-0" />
                Both sides are the same file; the verdict should come out &quot;too close to call&quot;.
              </p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

function Step({ index, title, lead, action, children }: { index: string; title: string; lead?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <div className="caption-mono text-muted-fg">{index}</div>
          <h2 className="text-h2 font-semibold">{title}</h2>
          {lead && <p className="text-[15px] text-muted-fg">{lead}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function SkillPicker({ side, value, file, skills, onChange, onUpload }: { side: "a" | "b"; value: string; file?: SkillFile; skills: SkillFile[]; onChange: (v: string) => void; onUpload: (f: File) => void }) {
  const [over, setOver] = useState(false);
  const parsed = file ? parseSkill(file.name, file.content) : null;
  const S = side === "a" ? "A" : "B";
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files[0];
    if (f) onUpload(f);
  };
  return (
    <div
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-surface transition-colors duration-150 ${over ? "border-dashed border-accent-strong" : "border-border"}`}
    >
      <span aria-hidden className={`h-1 ${side === "a" ? "bg-a-line" : "bg-b-line"}`} />
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center gap-2">
          <SideBadge kind={S} />
          <span className="text-sm font-medium">Skill {S}</span>
        </div>
        <div className="flex min-w-0 gap-2">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`Skill ${S} file`}
            className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-surface px-2.5 text-sm text-fg outline-none focus:ring-2 focus:ring-ring/30"
          >
            {skills.length === 0 && <option value="">Drop a .md file here</option>}
            {skills.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
                {s.example ? " (example)" : ""}
              </option>
            ))}
          </select>
          <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-medium transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring/30 hover:bg-input/50">
            <Upload />
            <span>Upload</span>
            <input type="file" accept=".md,text/markdown" className="sr-only" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
          </label>
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          {parsed ? (
            <motion.div key={parsed.name + value} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={springSnappy} className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 truncate font-medium">{parsed.name}</span>
                <MetaChip>≈{parsed.approxTokens.toLocaleString()} tokens</MetaChip>
              </div>
              <p className="line-clamp-3 text-sm text-muted-fg">{parsed.description}</p>
            </motion.div>
          ) : (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-muted-fg">
              Pick a file, upload one, or drag a .md file onto this box.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {over && (
        <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center bg-accent/15 backdrop-blur-[1px]">
          <span className="rounded-full bg-fg px-3 py-1 text-xs font-medium text-bg">Drop to upload as skill {S}</span>
        </div>
      )}
    </div>
  );
}

type Run = ReturnType<typeof useRun>;

function Progress({ run, names, now, showDetails, setShowDetails }: { run: Run; names: { A: string; B: string }; now: number; showDetails: boolean; setShowDetails: (f: (x: boolean) => boolean) => void }) {
  const tasks = (run.data.tasks as { tasks?: Task[] } | undefined)?.tasks ?? [];
  const outputs = (run.data.execute as { outputs?: Output[] } | undefined)?.outputs ?? [];
  const triggerRows = (run.data.trigger as { rows?: TriggerRow[] } | undefined)?.rows ?? [];
  const ab = (run.data.judge as { summary?: Record<string, { left: number; right: number; tie: number }> } | undefined)?.summary?.AvB;
  const expectedOutputs = 3 * tasks.filter((t) => t.kind !== "nearMiss").reduce((n, t) => n + runsFor(DEFAULT_SETTINGS, t), 0);
  const fresh = run.calls.filter((c) => !c.cached);
  const cost = fresh.reduce((x, c) => x + callCost(c.model, c.inputTokens, c.outputTokens), 0);
  const unpriced = run.calls.some((c) => !isPriced(c.model));
  const elapsed = run.startedAt ? Math.max(0, Math.round((now - run.startedAt) / 1000)) : 0;

  const detail: Record<string, string> = {
    "Write test requests": tasks.length ? `${tasks.length} requests written` : "",
    "Check when each skill gets loaded": triggerRows.length ? `${triggerRows.filter((r) => r.A && r.B).length} of ${triggerRows.length} checked` : "",
    "Run both skills, and no skill": expectedOutputs ? `${outputs.length} of ${expectedOutputs} answers` : "",
    "Judge the answers blind": ab ? lead(ab, names) : "",
  };

  const steps = STEPS.map((step) => ({ label: step.label, status: stepStatus(step.stages, run.stages) as StepStatus, detail: detail[step.label] || undefined }));
  const done = steps.filter((s) => s.status === "done").length;
  const current = steps.find((s) => s.status === "running");
  const progress = done / steps.length;
  const cached = run.calls.length - fresh.length;

  return (
    <main className="container-page flex-1 py-10 lg:py-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(340px,440px)] lg:gap-16">
        <div className="min-w-0 space-y-8">
          <RevealUp className="space-y-4">
            <MonoLabel>[ {run.phase === "done" ? "Finished, opening results" : "Running"} ]</MonoLabel>
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-h1 font-semibold">
              <span className="flex min-w-0 items-center gap-2.5"><SideDot kind="A" className="size-3" /><span className="min-w-0 [overflow-wrap:anywhere]">{names.A}</span></span>
              <span className="text-muted-fg">vs</span>
              <span className="flex min-w-0 items-center gap-2.5"><SideDot kind="B" className="size-3" /><span className="min-w-0 [overflow-wrap:anywhere]">{names.B}</span></span>
            </h1>
            <div className="flex flex-wrap gap-2 text-sm">
              <MetaChip title="Elapsed">
                <span className="font-mono">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</span> elapsed
              </MetaChip>
              <MetaChip>{fresh.length} API calls</MetaChip>
              {!unpriced && <MetaChip>${cost.toFixed(2)} so far</MetaChip>}
              {cached > 0 && <MetaChip className="bg-accent/40 text-fg">{cached} reused from cache</MetaChip>}
            </div>
          </RevealUp>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">{done} of {steps.length} steps</span>
              <span className="font-mono text-xs tabular-nums text-muted-fg">{Math.round(progress * 100)}%</span>
            </div>
            <ProgressBar value={progress} label="Overall progress" />
          </div>

          <Stepper steps={steps} />

          <AnimatePresence>
            {ab && ab.left + ab.right + ab.tie > 0 && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={springSoft} className="rounded-xl border border-border bg-surface-muted/60 p-5" aria-live="polite">
                <MonoLabel className="block">[ Live score ]</MonoLabel>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p key={lead(ab, names)} className="mt-2 text-h3 font-semibold sm:text-xl" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={springSnappy}>
                    {lead(ab, names)}
                  </motion.p>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap gap-3">
            <Button variant="danger" onClick={run.stop} iconStart={<Stop />}>
              Stop
            </Button>
            <Button variant="outline" onClick={() => setShowDetails((x) => !x)} aria-expanded={showDetails}>
              {showDetails ? "Hide" : "Show"} live details
            </Button>
          </div>
          <p className="text-sm text-muted-fg">Keep this tab open until it finishes; closing it stops the run.</p>
        </div>

        <div className="order-first lg:order-none">
          <div className="lg:sticky lg:top-24">
            <SceneStage mode="progress" progress={progress} label="The two skills drift together as the comparison progresses." className="aspect-[16/9] w-full rounded-2xl border border-border bg-scene lg:aspect-square">
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between gap-3 p-4">
                <span className="caption-mono min-w-0 truncate text-muted-fg">
                  <Scramble text={current ? current.label : run.phase === "done" ? "Verdict ready" : "Starting"} active={!!current} />
                </span>
                <span className="caption-mono shrink-0 tabular-nums text-muted-fg">{String(done).padStart(2, "0")}/{String(steps.length).padStart(2, "0")}</span>
              </div>
            </SceneStage>
          </div>
        </div>
      </div>
      {showDetails && (
        <div className="mt-12">
          <StageCards stages={run.stages} data={run.data} calls={run.calls} names={names} />
        </div>
      )}
    </main>
  );
}

function lead(ab: { left: number; right: number; tie: number }, names: { A: string; B: string }) {
  const so = `(${ab.tie} tie${ab.tie === 1 ? "" : "s"}) so far`;
  if (ab.left === ab.right) return `Level at ${ab.left}–${ab.right} ${so}`;
  return ab.right > ab.left ? `${names.B} is ahead ${ab.right}–${ab.left} ${so}` : `${names.A} is ahead ${ab.left}–${ab.right} ${so}`;
}
