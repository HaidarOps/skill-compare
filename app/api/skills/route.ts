import { isMock } from "@/lib/claude";
import { listSkills, saveSkillFile } from "@/lib/files";
import { ownerId } from "@/lib/owner";

export async function GET() {
  return Response.json({ mock: isMock(), skills: await listSkills(await ownerId()) });
}

export async function POST(req: Request) {
  const { name, content } = (await req.json()) as { name?: string; content?: string };
  if (!name || typeof content !== "string") return Response.json({ error: "name and content are required" }, { status: 400 });
  return Response.json({ name: await saveSkillFile(await ownerId(), name, content) });
}
