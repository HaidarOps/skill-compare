import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { db, hasDatabase } from "./db";

export type SkillFile = { name: string; content: string; example: boolean };

/** The example skills everyone starts with, read-only, shipped in the repo. */
const EXAMPLES_DIR = path.join(process.cwd(), "examples");
/** Your own skills when there's no database. Not committed. */
const SKILLS_DIR = path.join(process.cwd(), "skills");

function safeName(name: string) {
  const base = path.basename(name).replace(/[^A-Za-z0-9._-]/g, "-");
  return base.endsWith(".md") ? base : `${base}.md`;
}

async function readDir(dir: string, example: boolean): Promise<SkillFile[]> {
  let names: string[];
  try {
    names = (await readdir(dir)).filter((f) => f.endsWith(".md"));
  } catch {
    return [];
  }
  return Promise.all(names.map(async (name) => ({ name, content: await readFile(path.join(dir, name), "utf8"), example })));
}

/** The owner's own skills (from the database, or the skills folder). */
async function ownSkills(owner: string): Promise<SkillFile[]> {
  if (!hasDatabase()) return readDir(SKILLS_DIR, false);
  const sql = await db();
  return (await sql`SELECT name, content, false AS example FROM skills WHERE owner = ${owner}`) as SkillFile[];
}

/** The visitor's own skills plus the examples; their own file wins when names clash. */
export async function listSkills(owner: string): Promise<SkillFile[]> {
  const [own, examples] = await Promise.all([ownSkills(owner), readDir(EXAMPLES_DIR, true)]);
  const names = new Set(own.map((s) => s.name));
  return [...own, ...examples.filter((s) => !names.has(s.name))].sort((x, y) => x.name.localeCompare(y.name));
}

export async function readSkillFile(owner: string, name: string) {
  const file = safeName(name);
  if (hasDatabase()) {
    const sql = await db();
    const rows = (await sql`SELECT content FROM skills WHERE owner = ${owner} AND name = ${file}`) as { content: string }[];
    if (rows.length) return rows[0].content;
  } else {
    const own = await readFile(path.join(SKILLS_DIR, file), "utf8").catch(() => null);
    if (own != null) return own;
  }
  return readFile(path.join(EXAMPLES_DIR, file), "utf8").catch(() => {
    throw new Error(`No skill named ${name}`);
  });
}

/** Always saves to the visitor's own skills, so editing an example makes a private copy. */
export async function saveSkillFile(owner: string, name: string, content: string) {
  const file = safeName(name);
  if (hasDatabase()) {
    const sql = await db();
    await sql`INSERT INTO skills (owner, name, content) VALUES (${owner}, ${file}, ${content})
      ON CONFLICT (owner, name) DO UPDATE SET content = EXCLUDED.content, updated_at = now()`;
  } else {
    await mkdir(SKILLS_DIR, { recursive: true });
    await writeFile(path.join(SKILLS_DIR, file), content);
  }
  return file;
}
