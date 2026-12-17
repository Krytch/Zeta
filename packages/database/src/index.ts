import { readFileSync } from "node:fs";

export { ftsQuery, normalizeVietnamese } from "@platform/core";

/** Node-only schema utilities. The desktop app applies the exact same SQL from Rust. */
export interface SqlLike {
  exec(sql: string): void;
  prepare(sql: string): {
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
    run(...params: unknown[]): unknown;
  };
}

export interface Migration {
  name: string;
  sql: string;
}

function loadMigration(name: string): string {
  return readFileSync(new URL(`../migrations/${name}`, import.meta.url), "utf8");
}

export const MIGRATIONS: readonly Migration[] = [
  { name: "0001_init.sql", sql: loadMigration("0001_init.sql") },
  { name: "0002_fts.sql", sql: loadMigration("0002_fts.sql") },
];

export function applyMigrations(db: SqlLike): string[] {
  db.exec("CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  db.exec("PRAGMA foreign_keys = ON");
  const applied: string[] = [];
  for (const migration of MIGRATIONS) {
    const key = `migration:${migration.name}`;
    const row = db.prepare("SELECT value FROM schema_meta WHERE key = ?").get(key) as
      { value: string } | undefined;
    if (row) continue;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(migration.sql);
      db.prepare("INSERT INTO schema_meta(key, value) VALUES (?, ?)").run(
        key,
        new Date().toISOString(),
      );
      db.exec("COMMIT");
      applied.push(migration.name);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  return applied;
}
