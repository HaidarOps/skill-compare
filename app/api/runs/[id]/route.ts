import { hasDatabase } from "@/lib/db";
import { ownerId } from "@/lib/owner";
import { getRun } from "@/lib/runs";

/**
 * Anyone with the link can open a run; `mine` says whether it belongs to this visitor. The owner id is never sent.
 * Without a database there's one local user, who owns every run.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const found = await getRun((await params).id);
  if (!found) return Response.json({ error: "Run not found" }, { status: 404 });
  return Response.json({ ...found.run, mine: !hasDatabase() || found.owner === (await ownerId()) });
}
