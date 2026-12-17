import { Pool } from "pg";
import { ensurePostgresSyncSchema, type PoolLike } from "./index.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is required for the PostgreSQL sync migration.");
  process.exitCode = 1;
} else {
  const pool = new Pool({
    connectionString,
    ...(process.env.DATABASE_SSL === "true" ? { ssl: { rejectUnauthorized: false } } : {}),
  });
  try {
    await ensurePostgresSyncSchema(pool as unknown as PoolLike);
    console.log("PostgreSQL sync tables are ready.");
  } catch (error) {
    console.error("PostgreSQL sync migration failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
