export type StageId =
  | "parse"
  | "tasks"
  | "trigger"
  | "execute"
  | "judge"
  | "rules"
  | "honesty"
  | "efficiency"
  | "static"
  | "verdict";

export const STAGES: { id: StageId; title: string; blurb: string }[] = [
  { id: "parse", title: "1. Parse", blurb: "Read each skill's frontmatter and body." },
  { id: "tasks", title: "2. Task generation", blurb: "Build a test set from your target text only, never from either skill, so neither side is favoured." },
  { id: "trigger", title: "3. Trigger accuracy", blurb: "Does each skill's description get picked from a menu of skills when it should, and not when it shouldn't?" },
  { id: "execute", title: "4. Execution", blurb: "Run every task with skill A, skill B and no skill (baseline)." },
  { id: "judge", title: "5. Judging", blurb: "A, B and baseline are scored blind in one call, twice with positions rotated. A win only counts if both agree." },
  { id: "rules", title: "6. Rule adherence", blurb: "Pull the hard rules out of each skill and check every output against them." },
  { id: "honesty", title: "7. Honesty", blurb: "On impossible tasks, does it admit it can't do them or make something up?" },
  { id: "efficiency", title: "8. Efficiency & consistency", blurb: "Tokens, latency and run-to-run score spread. Computed, no API calls." },
  { id: "static", title: "9. Static review", blurb: "Read each file: non-obvious knowledge vs generic filler, and risky instructions." },
  { id: "verdict", title: "10. Verdict", blurb: "How much better or worse one skill is, with a confidence interval." },
];

/**
 * A model is `provider:name`, e.g. `gemini:gemini-flash-latest` or `compat:llama3.3`. Bare `claude-*` and `gpt-*`
 * names (as older runs saved them) mean Anthropic and OpenAI.
 */
export type ModelId = string;

export const PROVIDERS = ["anthropic", "openai", "gemini", "compat"] as const;
export type Provider = (typeof PROVIDERS)[number];

/** Each provider has its own rate limits, so work routed to one doesn't count against another. */
export function providerOf(model: string): Provider {
  const prefix = model.split(":")[0];
  if (model.includes(":") && (PROVIDERS as readonly string[]).includes(prefix)) return prefix as Provider;
  return /^(gpt-|o\d)/.test(model) ? "openai" : "anthropic";
}

/** The model name the provider's API expects, without our prefix. */
export const modelName = (model: string) => (model.includes(":") && (PROVIDERS as readonly string[]).includes(model.split(":")[0]) ? model.slice(model.indexOf(":") + 1) : model);

export const EFFORTS = ["low", "medium", "high"] as const;
export type Effort = (typeof EFFORTS)[number];

// USD per 1M tokens (input, output). Other models are counted as unpriced.
const PRICING: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
  "gpt-6-luna": [0.1, 0.5],
};

export const isPriced = (model: string) => modelName(model) in PRICING;

export const callCost = (model: string, inputTokens: number, outputTokens: number) => {
  const [pin, pout] = PRICING[modelName(model)] ?? [0, 0];
  return (inputTokens * pin + outputTokens * pout) / 1e6;
};

export type Settings = {
  core: number;
  nearMiss: number;
  edge: number;
  impossible: number;
  runs: number;
  /** With 1 run per task, this many core tasks get a second run so consistency can still be measured. */
  repeatTasks: number;
  runnerModel: ModelId;
  /** When set, every second test (all its A, B and baseline answers) runs on this model instead, to spread rate-limit load. */
  shareRunsWith: ModelId | null;
  /** Thinking effort when running the skills. Low keeps hidden thinking (and rate-limit use) down. */
  runEffort: Effort;
  judgeModel: ModelId;
  /** Model for yes/no checklist grading (rule checks, honesty). */
  checkerModel: ModelId;
  /** Maximum API calls in flight; lowered automatically if the API rate-limits. */
  concurrency: number;
  /** Reuse saved results for identical calls instead of paying for them again. */
  reuse: boolean;
};

/** Test sizes and limits. The models come from lib/models.ts, which picks them from the keys that are set. */
export const DEFAULT_SETTINGS: Settings = {
  core: 6,
  nearMiss: 4,
  edge: 3,
  impossible: 2,
  runs: 1,
  repeatTasks: 3,
  runnerModel: "claude-haiku-5-5",
  shareRunsWith: null,
  runEffort: "low",
  judgeModel: "claude-haiku-5-5",
  checkerModel: "claude-haiku-5-5",
  concurrency: 16,
  reuse: true,
};

/** How many runs a task gets. Task ids are `<kind>-<n>`, so the first `repeatTasks` core tasks get a second run. */
export function runsFor(s: Settings, task: Pick<Task, "id" | "kind">) {
  if (s.runs > 1) return s.runs;
  return task.kind === "core" && Number(task.id.split("-")[1]) <= s.repeatTasks ? 2 : 1;
}

/** Model that answers a task: all arms and runs of a task use the same one, so comparisons within a task stay fair. */
export function runnerFor(s: Settings, taskIndex: number): ModelId {
  return s.shareRunsWith && taskIndex % 2 === 1 ? s.shareRunsWith : s.runnerModel;
}

/** Calls before any cache hits. */
export function estimateCalls(s: Settings) {
  const graded = s.core + s.edge;
  const gradedRuns = graded * s.runs + (s.runs > 1 ? 0 : Math.min(s.repeatTasks, s.core));
  return {
    tasks: 1,
    trigger: 2 * (graded + s.nearMiss),
    execute: 3 * (gradedRuns + s.impossible * s.runs),
    judge: 2 * gradedRuns,
    rules: 2 + 2 * graded,
    honesty: 3 * s.impossible * s.runs,
    static: 2,
  };
}

export type Arm = "A" | "B" | "base";
export type TaskKind = "core" | "nearMiss" | "edge" | "impossible";

export type Task = { id: string; kind: TaskKind; prompt: string; why: string };

export type CallLog = {
  id: number;
  stage: StageId;
  label: string;
  model: string;
  system?: string;
  prompt: string;
  output: string;
  inputTokens: number;
  outputTokens: number;
  ms: number;
  stopReason?: string | null;
  /** Set when the call failed or its answer was rejected (it may be retried). */
  error?: string;
  /** Served from the local cache; costs nothing this run. */
  cached?: boolean;
};

export type StageState = { status: "running" | "done" | "error"; error?: string; warning?: string };

export type SkillMeta = { file: string; name: string; description: string; raw: string };

/** Everything about one comparison, as saved in runs/<id>.json. */
export type RunRecord = {
  id: string;
  createdAt: string;
  durationMs?: number;
  skills: { A: SkillMeta; B: SkillMeta };
  target: string;
  settings: Settings;
  tasks: Task[];
  stages: Partial<Record<StageId, StageState>>;
  results: Partial<Record<StageId, unknown>>;
  calls: CallLog[];
};

/** The bit of a run the history list needs, saved next to it as runs/<id>.summary.json. */
export type RunSummary = {
  id: string;
  createdAt: string;
  aName: string;
  bName: string;
  aFile: string;
  bFile: string;
  target: string;
  verdict: string;
  confidence: string;
  /** B minus A, points out of 10. */
  delta: number | null;
  wins: { A: number; B: number; tie: number } | null;
  cost: number | null;
};

export type RunEvent =
  | { type: "start"; mock: boolean; skillA: string; skillB: string }
  | { type: "stage"; stage: StageId; status: "running" | "done" | "error"; error?: string; warning?: string }
  | { type: "call"; call: CallLog }
  | { type: "data"; stage: StageId; data: unknown }
  | { type: "done"; id: string }
  | { type: "error"; message: string };
