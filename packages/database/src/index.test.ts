import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { applyMigrations, ftsQuery, normalizeVietnamese } from "./index";

function freshDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA journal_mode = WAL");
  applyMigrations(db as never);
  return db;
}

describe("SQLite migrations", () => {
  it("applies once and is idempotent", () => {
    const db = freshDb();
    expect(applyMigrations(db as never)).toEqual([]);
    const rows = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as Array<{
      name: string;
    }>;
    const names = rows.map((r) => r.name);
    expect(names).toContain("outbox");
    expect(names).toContain("notes_fts");
    expect(names).toContain("dependency_edges");
  });

  it("enforces foreign keys and unique idempotency keys", () => {
    const db = freshDb();
    expect(() =>
      db
        .prepare("INSERT INTO dependency_edges(from_id, to_id, kind) VALUES (?, ?, ?)")
        .run("missing-a", "missing-b", "required"),
    ).toThrow();
    const outbox = {
      id: "op_1",
      entity_id: "n_1",
      entity_type: "note",
      op_type: "update",
      payload_json: "{}",
      policy: "versioned-conflict",
      idempotency_key: "n_1:2:update",
      version: 2,
      created_at: new Date().toISOString(),
    };
    db.prepare(
      `INSERT INTO outbox(id, entity_id, entity_type, op_type, payload_json, policy, idempotency_key, version, created_at)
       VALUES (@id, @entity_id, @entity_type, @op_type, @payload_json, @policy, @idempotency_key, @version, @created_at)`,
    ).run(outbox);
    expect(() =>
      db
        .prepare(
          `INSERT INTO outbox(id, entity_id, entity_type, op_type, payload_json, policy, idempotency_key, version, created_at)
         VALUES (@id, @entity_id, @entity_type, @op_type, @payload_json, @policy, @idempotency_key, @version, @created_at)`,
        )
        .run({ ...outbox, id: "op_2" }),
    ).toThrow();
  });

  it("indexes normalized Vietnamese notes with FTS5", () => {
    const db = freshDb();
    db.prepare(
      `INSERT INTO notes(id, entity_id, title, title_norm, body, body_norm, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "n_1",
      "lesson_prefix",
      "Đạ cú số",
      "da cu so",
      "Tổng tiền tố",
      "tong tien to",
      new Date().toISOString(),
    );
    const hits = db
      .prepare("SELECT rowid FROM notes_fts WHERE notes_fts MATCH ? ORDER BY rank")
      .all(ftsQuery("da cu so")) as Array<{ rowid: number }>;
    expect(hits).toHaveLength(1);
    expect(
      db.prepare("SELECT rowid FROM notes_fts WHERE notes_fts MATCH ?").all('"tong"'),
    ).toHaveLength(1);
  });
});

describe("text normalization", () => {
  it("strips Vietnamese diacritics but keeps word boundaries", () => {
    expect(normalizeVietnamese("Đường bay, Đỉnh cao Ăn uống")).toBe("duong bay, dinh cao an uong");
    expect(ftsQuery("cây tìm kiếm")).toBe('"cay" AND "tim" AND "kiem"');
  });
});
