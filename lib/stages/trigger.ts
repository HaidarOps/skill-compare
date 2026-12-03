import { hash } from "../stats";
import { publish, settle, skillOf, tasksOf, type Ctx } from "./context";

// Unrelated skills, so the menu looks like a real library and not just the job's neighbours.
const GENERIC = [
  { name: "pdf-tools", description: "Read, merge, split and fill PDF files. Use when the user mentions a PDF." },
  { name: "git-helper", description: "Write commit messages, resolve merge conflicts and explain git history." },
  { name: "email-drafter", description: "Draft professional emails and replies in a requested tone." },
];

type Side = { fired: boolean; chose: string | null };
export type TriggerRow = { taskId: string; kind: string; prompt: string; expected: boolean; A?: Side; B?: Side };

function metrics(rows: TriggerRow[], arm: "A" | "B") {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const r of rows) {
    const side = r[arm];
    if (!side) continue;
    if (side.fired && r.expected) tp++;
    else if (side.fired) fp++;
    else if (r.expected) fn++;
    else tn++;
  }
  const n = tp + fp + fn + tn;
  return {
    precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp + fn ? tp / (tp + fn) : null,
    accuracy: n ? (tp + tn) / n : null,
    tp, fp, fn, tn,
  };
}

export async function triggerStage(ctx: Ctx) {
  const tasks = tasksOf(ctx, "core", "edge", "nearMiss");
  const rows: TriggerRow[] = tasks.map((t) => ({ taskId: t.id, kind: t.kind, prompt: t.prompt, expected: t.kind !== "nearMiss" }));
  // Neighbours from task generation do jobs close to this one, which is what makes the test discriminating.
  const distractors = [...ctx.neighbours, ...GENERIC].filter((d, i, all) => all.findIndex((x) => x.name === d.name) === i);
  const snapshot = () => publish(ctx, "trigger", { rows, A: metrics(rows, "A"), B: metrics(rows, "B"), distractors });

  const jobs = (["A", "B"] as const).flatMap((arm) =>
    rows.map(async (row) => {
      const skill = skillOf(ctx, arm);
      const menu = distractors.filter((d) => d.name !== skill.name);
      menu.splice(Math.floor(hash(row.taskId + arm) * (menu.length + 1)), 0, { name: skill.name, description: skill.description });
      const system = `You are an assistant with a library of skills. Each skill is a set of expert instructions you can load.

Available skills:
${menu.map((m) => `- ${m.name}: ${m.description}`).join("\n")}

If the user's request matches one of these skills, call use_skill with its name before doing anything else. If none fits, answer normally without calling the tool.`;

      const res = await ctx.claude.call({
        stage: "trigger",
        label: `${arm} · ${row.taskId}`,
        model: ctx.settings.runnerModel,
        system,
        prompt: row.prompt,
        effort: "low",
        maxTokens: 2000,
        tools: [
          {
            name: "use_skill",
            description: "Load a skill's full instructions before answering.",
            strict: true,
            input_schema: {
              type: "object",
              properties: { name: { type: "string", enum: menu.map((m) => m.name) } },
              required: ["name"],
              additionalProperties: false,
            },
          },
        ],
        mock: () => {
          const fires = hash(row.taskId + arm + "fire") < (row.expected ? (arm === "A" ? 0.7 : 0.9) : 0.2);
          return fires ? { text: "", toolUses: [{ name: "use_skill", input: { name: skill.name } }] } : { text: "[mock] Answering directly." };
        },
      });
      const use = res.toolUses.find((u) => u.name === "use_skill");
      const chose = use ? String((use.input as { name?: string }).name ?? "") : null;
      row[arm] = { fired: chose === skill.name, chose };
      snapshot();
    }),
  );
  snapshot();
  await settle(ctx, "trigger", jobs);
}
