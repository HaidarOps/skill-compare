import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { db, hasDatabase } from "./db";
import { summarize } from "./insights";
import type { RunRecord, RunSummary, SkillMeta } from "./types";

const safeId = (id: string) => path.basename(id).replace(/[^A-Za-z0-9_.-]/g, "");

/** Without a database, runs are saved as runs/<id>.json, with the summary the history list needs next to it. */
const DIR = path.join(process.cwd(), "runs");
const fullPath = (id: string) => path.join(DIR, `${safeId(id)}.json`);
const summaryPath = (id: string) => path.join(DIR, `${safeId(id)}.summary.json`);
/** Owner of runs saved as files: a local copy has a single user, who owns them all. */
export const LOCAL_OWNER = "local";

/** Saves a run with its summary, which is all the history list needs. */
export async function saveRun(run: RunRecord, owner: string) {
  if (!hasDatabase()) {
    await mkdir(DIR, { recursive: true });
    await writeFile(fullPath(run.id), JSON.stringify(run, null, 2));
    await writeFile(summaryPath(run.id), JSON.stringify(summarize(run)));
    return;
  }
  const sql = await db();
  await sql`INSERT INTO runs (id, owner, created_at, summary, record)
    VALUES (${safeId(run.id)}, ${owner}, ${run.createdAt}, ${JSON.stringify(summarize(run))}::jsonb, ${JSON.stringify(run)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET created_at = EXCLUDED.created_at, summary = EXCLUDED.summary, record = EXCLUDED.record`;
}

/** Older run files predate ids, stage states and embedded skills; fill those in. */
export function normalize(id: string, raw: Record<string, unknown>, mtime: Date): RunRecord {
  if (raw.skills) return raw as unknown as RunRecord;
  const parse = (raw.results as Record<string, unknown> | undefined)?.parse as Record<"A" | "B", { file: string; name: string; description: string }> | undefined;
  const skill = (side: "A" | "B", file: unknown): SkillMeta => ({
    file: String(file ?? side),
    name: parse?.[side]?.name ?? String(file ?? side),
    description: parse?.[side]?.description ?? "",
    raw: "",
  });
  return {
    id,
    createdAt: mtime.toISOString(),
    skills: { A: skill("A", raw.skillA), B: skill("B", raw.skillB) },
    target: String(raw.target ?? ""),
    settings: raw.settings as RunRecord["settings"],
    tasks: (raw.tasks as RunRecord["tasks"]) ?? [],
    stages: {},
    results: (raw.results as RunRecord["results"]) ?? {},
    calls: (raw.calls as RunRecord["calls"]) ?? [],
  };
}

/** Any run by id, whoever owns it: results links can be shared. */
export async function getRun(id: string): Promise<{ run: RunRecord; owner: string } | null> {
  if (!hasDatabase()) {
    try {
      const [text, info] = await Promise.all([readFile(fullPath(id), "utf8"), stat(fullPath(id))]);
      return { run: normalize(safeId(id), JSON.parse(text), info.mtime), owner: LOCAL_OWNER };
    } catch {
      return null;
    }
  }
  const sql = await db();
  const rows = (await sql`SELECT owner, created_at, record FROM runs WHERE id = ${safeId(id)}`) as { owner: string; created_at: string | Date; record: Record<string, unknown> }[];
  return rows.length ? { run: normalize(safeId(id), rows[0].record, new Date(rows[0].created_at)), owner: rows[0].owner } : null;
}

/** The owner's runs, newest first. */
export async function listRuns(owner: string): Promise<RunSummary[]> {
  if (!hasDatabase()) return listRunFiles();
  const sql = await db();
  return ((await sql`SELECT summary FROM runs WHERE owner = ${owner} ORDER BY created_at DESC`) as { summary: RunSummary }[]).map((r) => r.summary);
}

/** Every run in the runs folder, newest first. Summaries missing for older runs are created on the way. */
async function listRunFiles(): Promise<RunSummary[]> {
  let files: string[];
  try {
    files = await readdir(DIR);
  } catch {
    return [];
  }
  const ids = files.filter((f) => f.endsWith(".json") && !f.endsWith(".summary.json")).map((f) => f.slice(0, -5));
  const summaries = await Promise.all(
    ids.map(async (id) => {
      try {
        return JSON.parse(await readFile(summaryPath(id), "utf8")) as RunSummary;
      } catch {
        const found = await getRun(id);
        if (!found) return null;
        const summary = summarize(found.run);
        await writeFile(summaryPath(id), JSON.stringify(summary)).catch(() => {});
        return summary;
      }
    }),
  );
  return summaries.filter((s): s is RunSummary => s !== null).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
}
