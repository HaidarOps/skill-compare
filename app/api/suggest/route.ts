import { z } from "zod";
import { createClaude, isMock } from "@/lib/claude";
import { readSkillFile } from "@/lib/files";
import { resolveModels } from "@/lib/models";
import { ownerId } from "@/lib/owner";
import { parseSkill } from "@/lib/skill";

/** Drafts the job description from the two skills' names and descriptions (not their bodies). */
export async function POST(req: Request) {
  const { a, b } = (await req.json()) as { a?: string; b?: string };
  if (!a || !b) return Response.json({ error: "Pick two skills first." }, { status: 400 });
  const owner = await ownerId();
  let skills;
  try {
    skills = [parseSkill(a, await readSkillFile(owner, a)), parseSkill(b, await readSkillFile(owner, b))];
  } catch {
    return Response.json({ error: "Could not read one of the skill files." }, { status: 404 });
  }

  const claude = createClaude(req.signal, () => {}, { concurrency: 1, reuse: true });
  try {
    const model = resolveModels()?.runnerModel;
    if (!model && !isMock()) return Response.json({ error: "No API key is set." }, { status: 503 });
    const { job } = await claude.json({
      stage: "tasks",
      label: "Suggest job description",
      model: model ?? "mock",
      effort: "low",
      schema: z.object({ job: z.string() }),
      prompt: `Two AI skills claim to do the same job. From their descriptions, write a neutral 1-3 sentence description of that job: what a user asks for and what a good result contains. Describe only what both skills claim; don't name either skill or favour features only one mentions.

${skills.map((s, i) => `Skill ${i + 1}: ${s.name}\n${s.description}`).join("\n\n")}`,
      mock: () => ({ job: `[mock] ${skills[0].description}` }),
    });
    return Response.json({ job });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
