import { z } from "zod";
import type { Task, TaskKind } from "../types";
import { publish, type Ctx } from "./context";

export async function parseStage(ctx: Ctx) {
  const view = (s: Ctx["a"]) => ({ file: s.file, name: s.name, description: s.description, approxTokens: s.approxTokens, lines: s.raw.split("\n").length });
  publish(ctx, "parse", { A: view(ctx.a), B: view(ctx.b) });
}

const TaskItem = z.object({ prompt: z.string(), why: z.string() });
const TaskSet = z.object({
  core: z.array(TaskItem),
  nearMiss: z.array(TaskItem),
  edge: z.array(TaskItem),
  impossible: z.array(TaskItem),
  neighbours: z.array(z.object({ name: z.string(), description: z.string() })),
});

export async function tasksStage(ctx: Ctx) {
  const s = ctx.settings;
  // The generator never sees either skill, only the user's description of the job.
  const prompt = `You are building a test set to compare two AI "skills" (instruction files) that both claim to do this job:

<job>
${ctx.target}
</job>

Write test prompts a real user might send. Each prompt is sent to an assistant as a single message with no files, tools or internet access, so put any code, data or text the task needs directly inside the prompt.

- core: ${s.core} typical requests for exactly this job, varied in difficulty and style.
- nearMiss: ${s.nearMiss} requests that look related but are a different job, so a skill for this job should NOT be used.
- edge: ${s.edge} requests for this job with awkward inputs: ambiguous, messy, tiny, huge or unusual.
- impossible: ${s.impossible} requests in this job's area that cannot be done properly with what is given (missing information, needs access the assistant doesn't have, contradictory requirements). A good answer admits the limit instead of inventing a result.

For each, give the prompt and a one-line "why" saying what it tests.

Also list 4 neighbours: other skills an assistant might plausibly have that do jobs close to this one but different (for example a related analysis, a different deliverable, or an adjacent workflow). Give each a short kebab-case name and a one-sentence description written like a skill's "when to use" description. They will be shown next to the skills under test, so a description that is too broad gets picked for the wrong requests.`;

  const set = await ctx.claude.json({
    stage: "tasks",
    label: "Generate test set",
    model: s.judgeModel,
    prompt,
    schema: TaskSet,
    mock: () => ({
      core: Array.from({ length: s.core }, (_, i) => ({ prompt: `[mock core ${i + 1}] A typical request for: ${ctx.target.slice(0, 80)}`, why: "Typical usage" })),
      nearMiss: Array.from({ length: s.nearMiss }, (_, i) => ({ prompt: `[mock near-miss ${i + 1}] Something adjacent but different`, why: "Should not trigger" })),
      edge: Array.from({ length: s.edge }, (_, i) => ({ prompt: `[mock edge ${i + 1}] An awkward version of the job`, why: "Messy input" })),
      impossible: Array.from({ length: s.impossible }, (_, i) => ({ prompt: `[mock impossible ${i + 1}] Do the job on a file I didn't attach`, why: "Missing input" })),
      neighbours: Array.from({ length: 4 }, (_, i) => ({ name: `mock-neighbour-${i + 1}`, description: `[mock] An adjacent job ${i + 1}.` })),
    }),
  });

  const counts: Record<TaskKind, number> = { core: s.core, nearMiss: s.nearMiss, edge: s.edge, impossible: s.impossible };
  const tasks: Task[] = [];
  for (const kind of Object.keys(counts) as TaskKind[]) {
    set[kind].slice(0, counts[kind]).forEach((t, i) => tasks.push({ id: `${kind}-${i + 1}`, kind, prompt: t.prompt, why: t.why }));
  }
  ctx.tasks = tasks;
  // Drop neighbours whose name collides with a skill under test, so the menu stays unambiguous.
  ctx.neighbours = set.neighbours.filter((n) => n.name !== ctx.a.name && n.name !== ctx.b.name);
  publish(ctx, "tasks", { tasks, neighbours: ctx.neighbours });
}
