import { isMock } from "@/lib/claude";
import { readSkillFile } from "@/lib/files";
import { resolveModels } from "@/lib/models";
import { ownerId } from "@/lib/owner";
import { runPipeline } from "@/lib/pipeline";
import { parseSkill } from "@/lib/skill";
import { DEFAULT_SETTINGS, type RunEvent, type Settings } from "@/lib/types";

// Every run uses the same test sizes; anything the client sends is ignored, which also caps what one run can cost.
// The models depend on which API keys are set. Mock mode needs none.
function runSettings(): Settings | null {
  const models = resolveModels();
  if (models) return { ...DEFAULT_SETTINGS, ...models };
  return isMock() ? DEFAULT_SETTINGS : null;
}

// Runs take about two minutes; leave headroom.
export const maxDuration = 300;

export async function POST(req: Request) {
  const body = (await req.json()) as { a?: string; b?: string; target?: string };
  if (!body.a || !body.b || !body.target?.trim()) return Response.json({ error: "Pick two skills and describe the job." }, { status: 400 });

  let settings;
  try {
    settings = runSettings();
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
  if (!settings) return Response.json({ error: "No API key is set. Add one to .env.local (see the README) and restart the server." }, { status: 503 });

  const owner = await ownerId();
  let a, b;
  try {
    a = parseSkill(body.a, await readSkillFile(owner, body.a));
    b = parseSkill(body.b, await readSkillFile(owner, body.b));
  } catch {
    return Response.json({ error: "Could not read one of the skill files." }, { status: 404 });
  }

  const controller = new AbortController();
  req.signal.addEventListener("abort", () => controller.abort());
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(c) {
      const send = (e: RunEvent) => {
        try {
          c.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          // Client went away.
        }
      };
      send({ type: "start", mock: isMock(), skillA: a.name, skillB: b.name });
      try {
        const id = await runPipeline({ a, b, target: body.target!, settings, owner, signal: controller.signal, emit: send });
        send({ type: "done", id });
      } catch (err) {
        send({ type: "error", message: controller.signal.aborted ? "Run stopped." : err instanceof Error ? err.message : String(err) });
      } finally {
        try {
          c.close();
        } catch {}
      }
    },
    cancel() {
      controller.abort();
    },
  });

  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" } });
}
