import { Pool, neon, neonConfig } from "@neondatabase/serverless";

// Pool for transactions and standard queries
let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL environment variable is not set");
    }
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
