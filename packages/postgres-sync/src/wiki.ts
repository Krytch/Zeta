import type { PoolLike } from "./index.ts";

export type WikiArticleRecord = Record<string, unknown> & {
  id: string;
  status: "draft" | "published";
};

export interface WikiContentStore {
  listPublished(): Promise<WikiArticleRecord[]>;
  upsertMany(articles: readonly WikiArticleRecord[]): Promise<void>;
}

export async function ensureWikiArticlesSchema(pool: PoolLike): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS wiki_articles (
      id text PRIMARY KEY,
      status text NOT NULL CHECK (status IN ('draft', 'published')),
      article jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await pool.query("ALTER TABLE wiki_articles ENABLE ROW LEVEL SECURITY");
  await pool.query(`
    DROP POLICY IF EXISTS wiki_articles_public_read ON wiki_articles
  `);
  await pool.query(`
    CREATE POLICY wiki_articles_public_read ON wiki_articles
    FOR SELECT TO PUBLIC
    USING (status = 'published')
  `);
  await pool.query("GRANT SELECT ON wiki_articles TO PUBLIC");

  await pool.query("ALTER TABLE sync_documents ENABLE ROW LEVEL SECURITY");
  await pool.query("ALTER TABLE outbox_processed ENABLE ROW LEVEL SECURITY");
}

export function createPostgresWikiStore(pool: PoolLike): WikiContentStore {
  return {
    async listPublished() {
      const result = await pool.query(
        `SELECT article FROM wiki_articles WHERE status = 'published'
         ORDER BY article->>'track', article->>'categoryId', article->>'id'`,
      );
      return result.rows.map((row) => row.article as WikiArticleRecord);
    },
    async upsertMany(articles) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const article of articles) {
          const updatedAt =
            typeof article.updatedAt === "string" ? article.updatedAt : new Date().toISOString();
          await client.query(
            `INSERT INTO wiki_articles (id, status, article, updated_at)
             VALUES ($1, $2, $3::jsonb, $4)
             ON CONFLICT (id) DO UPDATE
             SET status = EXCLUDED.status,
                 article = EXCLUDED.article,
                 updated_at = EXCLUDED.updated_at`,
            [article.id, article.status, JSON.stringify(article), updatedAt],
          );
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
