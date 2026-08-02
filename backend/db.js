import { migrations } from './migrations.js';

let _db = null;

// ── Helper: strip sslmode from URL so pg.Pool doesn't fight with ssl option ──
function stripSslMode(url) {
  return url.replace(/([?&])sslmode=[^&]*/g, (match, sep) => (sep === '?' ? '?' : ''));
}

// ── Thin adapter so both backends expose the same query(sql, params) API ────
function makeAdapter(queryFn) {
  return {
    query: async (sql, params = []) => {
      const result = await queryFn(sql, params);
      return { rows: result.rows };
    },
  };
}

async function createDb() {
  if (process.env.DATABASE_URL) {
    // ── Production: real Postgres via pg.Pool ───────────────────────────────
    const { default: pg } = await import('pg');
    const { Pool } = pg;
    const pool = new Pool({
      connectionString: stripSslMode(process.env.DATABASE_URL),
      ssl: { rejectUnauthorized: false },
    });
    console.log('[db] Using pg.Pool (DATABASE_URL set)');
    return makeAdapter((sql, params) => pool.query(sql, params));
  } else {
    // ── Local dev: PGlite embedded Postgres ────────────────────────────────
    const { PGlite } = await import('@electric-sql/pglite');
    const client = new PGlite('/tmp/pglite-data');
    await client.waitReady;
    console.log('[db] Using PGlite at /tmp/pglite-data');
    return makeAdapter((sql, params) => client.query(sql, params));
  }
}

export async function getDb() {
  if (!_db) {
    _db = await createDb();
  }
  return _db;
}

// ── Run all migrations idempotently at startup ────────────────────────────
export async function initDb() {
  const db = await getDb();
  console.log('[db] Running migrations…');
  for (const sql of migrations) {
    await db.query(sql);
  }
  console.log('[db] Migrations complete.');
  return db;
}
