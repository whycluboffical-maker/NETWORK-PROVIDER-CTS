import { Pool } from 'pg';

/**
 * Shared connection pool for the whole application.
 *
 * Previously every controller/service opened its own `new Client()` per
 * request and closed it afterwards. Against a managed database (RDS) that
 * pays a full TCP + TLS + auth handshake on every request and exhausts the
 * instance connection limit under concurrency. A single pool reuses
 * connections across requests instead.
 */
export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
  max: Number(process.env.DB_POOL_MAX ?? 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  // Managed Postgres (RDS) terminates TLS with certificates that aren't in
  // Node's default trust store, so verification is relaxed when DB_SSL is on.
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

/** Run a parameterized query using a pooled connection. */
export async function query(sql: string, params: any[] = []): Promise<any[]> {
  const result = await pool.query(sql, params);
  return result.rows;
}
