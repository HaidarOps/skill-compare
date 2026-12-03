import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/** With DATABASE_URL set, everything is stored in Postgres; without it, in local folders. */
export const hasDatabase = () => !!process.env.DATABASE_URL;

let sql: NeonQueryFunction<false, false> | null = null;
let schema: Promise<unknown> | null = null;

/**
 * Postgres connection (Neon over HTTP), created on first use rather than at import so `next build` works without
 * DATABASE_URL. The tables are created the first time each server instance touches the database.
 */
export async function db() {
  if (!sql) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
    sql = neon(process.env.DATABASE_URL);
  }
  const q = sql;
  schema ??= (async () => {
    await q`CREATE TABLE IF NOT EXISTS skills (owner text NOT NULL, name text NOT NULL, content text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (owner, name))`;
    await q`CREATE TABLE IF NOT EXISTS runs (id text PRIMARY KEY, owner text NOT NULL, created_at timestamptz NOT NULL, summary jsonb NOT NULL, record jsonb NOT NULL)`;
    await q`CREATE INDEX IF NOT EXISTS runs_owner ON runs (owner, created_at DESC)`;
    await q`CREATE TABLE IF NOT EXISTS cache (namespace text NOT NULL, key text NOT NULL, value jsonb NOT NULL, PRIMARY KEY (namespace, key))`;
  })().catch((err) => {
    schema = null;
    throw err;
  });
  await schema;
  return q;
}
