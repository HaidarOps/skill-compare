import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { db, hasDatabase } from "./db";

/** Stable key for a request: any change to model, prompt, schema etc. gives a new key. */
export const cacheKey = (parts: unknown) => createHash("sha256").update(JSON.stringify(parts)).digest("hex");

/**
 * Saved API results, one database row (or, without a database, one file under cache/) per request. Mock results live apart from real ones.
 * With `read` false nothing is served from the cache, but fresh results are still saved.
 */
export function createCache(namespace: "live" | "mock", read: boolean) {
  const file = (key: string) => path.join(process.cwd(), "cache", namespace, key.slice(0, 2), `${key}.json`);
  return {
    async get<T>(key: string): Promise<T | null> {
      if (!read) return null;
      try {
        if (!hasDatabase()) return JSON.parse(await readFile(file(key), "utf8")) as T;
        const sql = await db();
        const rows = (await sql`SELECT value FROM cache WHERE namespace = ${namespace} AND key = ${key}`) as { value: T }[];
        return rows[0]?.value ?? null;
      } catch {
        return null;
      }
    },
    async set(key: string, value: unknown) {
      if (!hasDatabase()) {
        await mkdir(path.dirname(file(key)), { recursive: true });
        await writeFile(file(key), JSON.stringify(value));
        return;
      }
      const sql = await db();
      await sql`INSERT INTO cache (namespace, key, value) VALUES (${namespace}, ${key}, ${JSON.stringify(value)}::jsonb)
        ON CONFLICT (namespace, key) DO UPDATE SET value = EXCLUDED.value`;
    },
  };
}
