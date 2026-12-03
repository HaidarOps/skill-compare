"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { RunSummary } from "@/lib/types";
import { AnimatedNumber } from "./ui/animated-number";
import { MetaChip, MonoLabel, SideDot, ToneBadge } from "./ui/badge";
import { ButtonLink } from "./ui/button";
import { ArrowRight } from "./ui/icons";
import { RevealUp, Stagger, StaggerItem } from "./ui/reveal";
import { SceneStage } from "./ui/scene-stage";
import { SectionHeader } from "./ui/section-header";
import { WinBar } from "./ui/win-bar";

export function Home() {
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  useEffect(() => {
    fetch("/api/runs")
      .then((r) => r.json())
      .then((j: { runs: RunSummary[] }) => setRuns(j.runs))
      .catch(() => setRuns([]));
  }, []);

  const clear = runs?.filter((r) => r.confidence === "clear").length ?? 0;
  const spent = runs?.reduce((x, r) => x + (r.cost ?? 0), 0) ?? 0;

  return (
    <main className="flex-1">
      {/* Hero: split feature (product §5.3) with a contained 3D stage (studio Pattern A, reduced scale) */}
      <section className="container-page grid items-center gap-10 pb-16 pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-16">
        <div className="order-2 space-y-8 lg:order-1">
          <RevealUp delay={0.05}>
            <MonoLabel>[ A/B testing for skill files ]</MonoLabel>
          </RevealUp>
          <RevealUp delay={0.1}>
            <h1 className="max-w-3xl text-display">Which skill file is better, and how do you improve it?</h1>
          </RevealUp>
          <RevealUp delay={0.18}>
            <p className="max-w-xl text-lead text-muted-fg">
              Give it two skills that claim to do the same job. It <span className="font-medium text-fg">writes test requests</span>, runs{" "}
              <span className="font-medium text-fg">both skills (and no skill)</span> on them, has a <span className="font-medium text-fg">blind judge</span> compare the answers, and tells you{" "}
              <span className="font-medium text-fg">which one wins and what to fix</span>.
            </p>
          </RevealUp>
          <RevealUp delay={0.26} className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/new" transitionTypes={["nav-forward"]} variant="accent" size="lg" iconEnd={<ArrowRight />}>
              New comparison
            </ButtonLink>
            <ButtonLink href="#history" variant="outline" size="lg">
              Past comparisons
            </ButtonLink>
          </RevealUp>
        </div>

        <div className="order-1 lg:order-2">
          <SceneStage label="Two stacks of pages, skill A and skill B, facing a turning verdict ring." className="aspect-[4/3] w-full rounded-2xl border border-border bg-scene sm:aspect-[5/4] lg:aspect-[1/1] xl:aspect-[6/5]">
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4">
              <MonoLabel className="flex items-center gap-1.5"><SideDot kind="A" />Skill A</MonoLabel>
              <MonoLabel className="flex items-center gap-1.5">Skill B<SideDot kind="B" /></MonoLabel>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4">
              <MonoLabel>[ blind judge ]</MonoLabel>
            </div>
          </SceneStage>
        </div>
      </section>

      {/* StatGroup (product §3.10) */}
      {runs && runs.length > 0 && (
        <section className="container-page">
          <dl className="grid grid-cols-3 gap-6 border-y border-border py-8 sm:gap-16">
            {[
              { label: "comparisons", node: <AnimatedNumber value={runs.length} /> },
              { label: "clear verdicts", node: <AnimatedNumber value={clear} /> },
              { label: "spent on API calls", node: <AnimatedNumber value={spent} format={{ style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 2 }} /> },
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-2">
                <dt className="text-sm text-muted-fg sm:text-base">{s.label}</dt>
                <dd className="text-stat font-semibold">{s.node}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="container-page space-y-8 pt-16 lg:pt-24" aria-labelledby="history">
        <SectionHeader
          id="history"
          index="01 / History"
          title="Past comparisons"
          count={runs?.length}
          action={
            <ButtonLink href="/new" transitionTypes={["nav-forward"]} variant="outline" iconEnd={<ArrowRight />}>
              New comparison
            </ButtonLink>
          }
        />
        {runs === null ? (
          <div className="space-y-2" aria-busy>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[76px] rounded-xl border border-border bg-surface-muted/60 animate-skeleton" />
            ))}
            <span className="sr-only">Loading…</span>
          </div>
        ) : runs.length === 0 ? (
          <div className="diagonal-bg rounded-xl border border-dashed border-border-strong px-6 py-12 text-center text-muted-fg">None yet. Your comparisons will show up here.</div>
        ) : (
          <Stagger as="ul" className="space-y-2">
            {runs.map((r, i) => (
              <StaggerItem key={r.id} i={i} as="li">
                <HistoryRow r={r} n={runs.length - i} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>
    </main>
  );
}

function HistoryRow({ r, n }: { r: RunSummary; n: number }) {
  return (
    <Link
      href={`/runs/${r.id}`}
      transitionTypes={["nav-forward"]}
      className="group grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-surface px-4 py-4 transition-colors duration-150 hover:border-border-strong hover:bg-surface-muted/40 sm:px-5 md:grid-cols-[auto_minmax(0,1fr)_auto_auto]"
    >
      <span className="font-mono text-xs tabular-nums text-muted-fg">{String(n).padStart(2, "0")}</span>
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
          <span className="flex min-w-0 items-center gap-1.5"><SideDot kind="A" /><span className="truncate">{r.aName}</span></span>
          <span className="text-muted-fg">vs</span>
          <span className="flex min-w-0 items-center gap-1.5"><SideDot kind="B" /><span className="truncate">{r.bName}</span></span>
        </div>
        <div className="mt-0.5 truncate text-sm text-muted-fg">{r.target}</div>
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-3 md:col-span-1 md:justify-end">
        <VerdictPill summary={r} />
        {r.wins && <WinBar wins={r.wins} names={{ A: r.aName, B: r.bName }} size="sm" className="w-24" />}
      </div>
      <div className="col-span-2 flex items-center justify-between gap-3 text-xs tabular-nums text-muted-fg md:col-span-1 md:block md:w-36 md:text-right">
        <div>{new Date(r.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</div>
        <div className="flex items-center gap-2 md:justify-end">
          {r.cost != null && <MetaChip>${r.cost.toFixed(2)}</MetaChip>}
          <ArrowRight className="text-muted-fg transition-transform duration-150 group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
}

function VerdictPill({ summary }: { summary: RunSummary }) {
  const tone = summary.confidence === "clear" ? "good" : summary.confidence === "inconclusive" ? "neutral" : "bad";
  return (
    <ToneBadge tone={tone}>
      {summary.verdict}
      {summary.delta != null && summary.confidence === "clear" && <span className="tabular-nums">(+{Math.abs(summary.delta).toFixed(1)})</span>}
    </ToneBadge>
  );
}
