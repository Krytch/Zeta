import { integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/** Drizzle definition matching ensurePostgresSyncSchema(); useful for migrations and introspection. */
export const syncDocuments = pgTable(
  "sync_documents",
  {
    uid: text("uid").notNull(),
    collection: text("collection").notNull(),
    documentId: text("document_id").notNull(),
    data: jsonb("data").notNull(),
    version: integer("version").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.uid, table.collection, table.documentId] })],
);

export const outboxProcessed = pgTable(
  "outbox_processed",
  {
    uid: text("uid").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    operationId: text("operation_id").notNull(),
    appliedAt: timestamp("applied_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.uid, table.idempotencyKey] })],
);

export const wikiArticles = pgTable("wiki_articles", {
  id: text("id").primaryKey(),
  status: text("status").notNull(),
  article: jsonb("article").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
