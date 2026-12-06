import "server-only";
/**
 * PostgreSQL access (Neon on Vercel, any Postgres locally).
 *
 * Connection string, in order: DATABASE_URL_POOLED → DATABASE_URL → POSTGRES_URL.
 * The pool is created lazily so `next build` never needs a database.
 */
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { randomBytes } from "node:crypto";
import { hasEnvKey, setGeneratedKey } from "./crypto";

let pool: Pool | null = null;

/** Works with the variables set by Neon, Vercel Postgres, Supabase or Prisma Postgres integrations. */
export const dbUrl = () =>
  process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.NEON_DATABASE_URL || process.env.STORAGE_URL || "";
export const hasDatabase = () => !!dbUrl();

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("The database is not configured. Add a Neon Postgres database to the Vercel project (it sets DATABASE_URL).");
  }
}

function getPool() {
  if (pool) return pool;
  const url = dbUrl();
  if (!url) throw new DatabaseNotConfiguredError();
  const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url) || /sslmode=disable/.test(url);
  // TLS: verified certificates by default (Neon, Prisma). Supabase's pooler uses its own CA, so it is
  // encrypted without certificate verification; DATABASE_SSL=no-verify does the same for other hosts.
  const noVerify = /supabase\.(com|co)/.test(url) || process.env.DATABASE_SSL === "no-verify";
  const cleanUrl = url.replace(/([?&])(sslmode|channel_binding|sslrootcert|supa|pgbouncer)=[^&]*/g, "$1").replace(/[?&]+$/, "").replace(/\?&+/, "?");
  pool = new Pool({
    connectionString: cleanUrl,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: local ? undefined : { rejectUnauthorized: !noVerify },
  });
  attachDatabasePool(pool);
  return pool;
}

export async function q<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  await ensureSchema();
  return (await getPool().query<T>(text, params)).rows;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const c = await getPool().connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/* ── Schema (idempotent) ───────────────────────────────────────── */
const SCHEMA = /* sql */ `
CREATE TABLE IF NOT EXISTS items (
  collection text NOT NULL,
  id text NOT NULL,
  status text,
  sort int NOT NULL DEFAULT 0,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection, id)
);
CREATE INDEX IF NOT EXISTS items_public ON items (collection, status);

CREATE TABLE IF NOT EXISTS singletons (
  key text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- personal data is stored encrypted (AES-256-GCM) in "enc"
CREATE TABLE IF NOT EXISTS applications (
  id text PRIMARY KEY,
  application_id text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  cnic_hash text,
  enc text NOT NULL,
  photo bytea,
  photo_type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS applications_cnic ON applications (cnic_hash);

CREATE TABLE IF NOT EXISTS messages (
  id text PRIMARY KEY,
  read boolean NOT NULL DEFAULT false,
  enc text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS talent (
  id text PRIMARY KEY,
  status text NOT NULL DEFAULT 'new',
  enc text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admins (
  id serial PRIMARY KEY,
  username text NOT NULL,
  display_name text NOT NULL DEFAULT 'Site Administrator',
  email text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'admin',
  password_hash text NOT NULL,
  totp_secret text,
  totp_enabled boolean NOT NULL DEFAULT false,
  totp_last_step bigint NOT NULL DEFAULT 0,
  must_change_password boolean NOT NULL DEFAULT false,
  theme text NOT NULL DEFAULT 'light',
  prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  password_changed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS admins_username ON admins (lower(username));

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  admin_id int NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'session',
  attempts int NOT NULL DEFAULT 0,
  ip_hash text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_admin ON sessions (admin_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket text PRIMARY KEY,
  count int NOT NULL,
  reset_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS login_events (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  username text,
  ip_hash text,
  user_agent text,
  success boolean NOT NULL,
  reason text
);

CREATE TABLE IF NOT EXISTS activity (
  id text PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  action text NOT NULL,
  entity text NOT NULL,
  label text NOT NULL,
  actor text
);

CREATE TABLE IF NOT EXISTS views_daily (
  day date PRIMARY KEY,
  views int NOT NULL DEFAULT 0,
  visits int NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS views_pages (
  path text PRIMARY KEY,
  views bigint NOT NULL DEFAULT 0
);

-- uploaded files (used when no Vercel Blob store is connected), stored in 2 MB chunks
CREATE TABLE IF NOT EXISTS files (
  id text PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL,
  kind text NOT NULL,
  size bigint NOT NULL,
  chunks int NOT NULL DEFAULT 0,
  complete boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS file_chunks (
  file_id text NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  idx int NOT NULL,
  data bytea NOT NULL,
  PRIMARY KEY (file_id, idx)
);

-- upgrades from v16
ALTER TABLE admins ADD COLUMN IF NOT EXISTS totp_last_step bigint NOT NULL DEFAULT 0;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS meta (
  key text PRIMARY KEY,
  value text NOT NULL
);
`;

let ready: Promise<void> | null = null;

export function ensureSchema() {
  if (!ready) {
    ready = (async () => {
      const c = await getPool().connect();
      try {
        await c.query("SELECT pg_advisory_lock(727001)");
        await c.query(SCHEMA);
        // encryption key: from DATA_ENCRYPTION_KEY, or generated once and kept in the database
        if (!hasEnvKey()) {
          let k = (await c.query<{ value: string }>("SELECT value FROM meta WHERE key = 'data_key'")).rows[0]?.value;
          if (!k) {
            k = randomBytes(32).toString("base64");
            await c.query("INSERT INTO meta (key, value) VALUES ('data_key', $1) ON CONFLICT (key) DO NOTHING", [k]);
            k = (await c.query<{ value: string }>("SELECT value FROM meta WHERE key = 'data_key'")).rows[0].value;
          }
          setGeneratedKey(k);
        }
        const seeded = await c.query("SELECT value FROM meta WHERE key = 'seeded'");
        if (!seeded.rowCount) {
          const { seedDatabase } = await import("./seed-db");
          await seedDatabase(c);
          await c.query("INSERT INTO meta (key, value) VALUES ('seeded', $1)", [new Date().toISOString()]);
        }
      } finally {
        await c.query("SELECT pg_advisory_unlock(727001)").catch(() => {});
        c.release();
      }
    })().catch((e) => {
      ready = null; // retry on the next request
      throw e;
    });
  }
  return ready;
}
