import { Pool, neon, neonConfig } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL || "postgresql://neondb_owner:npg_8PgtCcOoQVB6@ep-sweet-cell-bix915un-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

// Pool for transactions and standard queries
let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: databaseUrl });
  }
  return pool;
}

// SQL query helper
export async function query<T = any>(text: string, params: any[] = []): Promise<T[]> {
  const p = getPool();
  const res = await p.query(text, params);
  return res.rows as T[];
}

// Single row helper
export async function queryOne<T = any>(text: string, params: any[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] || null;
}
