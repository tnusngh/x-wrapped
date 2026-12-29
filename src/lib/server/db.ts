// The database: the permanent home of every Wrapped and the record of every fetch job.
// Postgres (Neon) in production; an in-memory copy with the same rules when DATABASE_URL is empty (dev only).
//
// The key trick is claim(): ONE atomic statement decides which server gets to fetch a username.
// If 10,000 people open the same viral link at once, exactly one fetch happens; everyone else waits for it.

import { neon } from "@neondatabase/serverless";
import { config, type Mode } from "./config";
import type { Wrapped } from "../types";
import { DATA_VERSION } from "../compute";

export type Key = { username: string; year: number; mode: Mode };
export type Row = {
  status: "pending" | "ready" | "error";
  data: Wrapped | null;
  error: string | null;
  errorCode: number | null;
  attempts: number;
  /** True when a finished Wrapped is old enough to refresh in the background. */
  stale: boolean;
};

export interface Store {
  kind: "postgres" | "memory";
  get(k: Key): Promise<Row | null>;
  /** Try to become the one server fetching this key. True = you own the job now. */
  claim(k: Key, redo?: boolean): Promise<boolean>; // redo = also take over a finished, fresh one
  saveReady(k: Key, data: Wrapped): Promise<void>;
  saveError(k: Key, message: string, code: number): Promise<void>;
  /** Someone is retrying on purpose: give a failed job its attempts back (the short retry pause still applies). */
  resetAttempts(k: Key): Promise<void>;
  recordUsage(postsRead: number): Promise<void>;
  ping(): Promise<boolean>;
}

const month = () => new Date().toISOString().slice(0, 7);

// ───────────────────────── Postgres ─────────────────────────
function postgresStore(url: string): Store {
  const sql = neon(url); // HTTP driver: no connection pool to exhaust, works from thousands of serverless instances
  const q = (text: string, params: unknown[] = []) => sql.query(text, params) as Promise<Record<string, unknown>[]>;
  const where = "username = $1 AND year = $2 AND mode = $3";
  const kp = (k: Key) => [k.username, k.year, k.mode];

  return {
    kind: "postgres",
    async get(k) {
      const rows = await q(
        `SELECT status, data, error, error_code, attempts,
                (status = 'ready' AND ready_at < now() - make_interval(hours => $4::int)) AS stale
         FROM wrapped WHERE ${where}`,
        [...kp(k), config.refreshAfterHours],
      );
      const r = rows[0];
      if (!r) return null;
      return { status: r.status as Row["status"], data: (r.data as Wrapped) ?? null, error: (r.error as string) ?? null, errorCode: (r.error_code as number) ?? null, attempts: Number(r.attempts), stale: Boolean(r.stale) };
    },
    async claim(k, redo = false) {
      const rows = await q(
        `INSERT INTO wrapped (username, year, mode, status, attempts, lease_until)
         VALUES ($1, $2, $3, 'pending', 1, now() + make_interval(secs => $4::float8))
         ON CONFLICT (username, year, mode) DO UPDATE SET
           status = 'pending',
           attempts = CASE WHEN wrapped.status = 'ready' THEN 1 ELSE wrapped.attempts + 1 END,
           lease_until = now() + make_interval(secs => $4::float8),
           error = NULL, error_code = NULL, updated_at = now()
         WHERE (wrapped.status = 'pending' AND wrapped.lease_until < now())
            OR (wrapped.status = 'error' AND wrapped.updated_at < now() - make_interval(secs => $5::float8) AND wrapped.attempts < $6::int)
            OR (wrapped.status = 'ready' AND wrapped.ready_at < now() - make_interval(hours => $7::int))
            OR (wrapped.status = 'ready' AND COALESCE((wrapped.data->>'v')::int, 0) < $8::int)
            OR (wrapped.status = 'ready' AND $9::boolean)
         RETURNING attempts`,
        [...kp(k), config.leaseSeconds, config.retryAfterErrorSeconds, config.maxAttempts, config.refreshAfterHours, DATA_VERSION, redo],
      );
      return rows.length > 0;
    },
    async saveReady(k, data) {
      await q(
        `UPDATE wrapped SET status = 'ready', data = $4::jsonb, error = NULL, error_code = NULL, attempts = 0,
           lease_until = NULL, ready_at = now(), updated_at = now() WHERE ${where}`,
        [...kp(k), JSON.stringify(data)],
      );
    },
    async saveError(k, message, code) {
      // A failed REFRESH keeps serving the old data and tries again after the pause; a failed first fetch becomes 'error'.
      await q(
        `UPDATE wrapped SET
           status = CASE WHEN data IS NULL THEN 'error' ELSE 'ready' END,
           ready_at = CASE WHEN data IS NULL THEN ready_at
                      ELSE now() - make_interval(hours => $6::int) + make_interval(secs => $7::float8) END,
           error = $4, error_code = $5, lease_until = NULL, updated_at = now()
         WHERE ${where}`,
        [...kp(k), message.slice(0, 500), code, config.refreshAfterHours, config.retryAfterErrorSeconds],
      );
    },
    async resetAttempts(k) {
      await q(`UPDATE wrapped SET attempts = 0 WHERE ${where} AND status = 'error'`, kp(k));
    },
    async recordUsage(postsRead) {
      await q(
        `INSERT INTO x_usage (month, fetches, posts_read) VALUES ($1, 1, $2)
         ON CONFLICT (month) DO UPDATE SET fetches = x_usage.fetches + 1, posts_read = x_usage.posts_read + $2, updated_at = now()`,
        [month(), postsRead],
      );
    },
    async ping() {
      await q("SELECT 1");
      return true;
    },
  };
}

// ───────────────────────── In-memory (dev) ─────────────────────────
function memoryStore(): Store {
  type M = Omit<Row, "stale"> & { leaseUntil: number; readyAt: number; updatedAt: number };
  const rows = new Map<string, M>();
  const id = (k: Key) => `${k.mode}:${k.year}:${k.username}`;
  const now = () => Date.now();

  return {
    kind: "memory",
    async get(k) {
      const r = rows.get(id(k));
      if (!r) return null;
      const stale = r.status === "ready" && r.readyAt < now() - config.refreshAfterHours * 3600_000;
      return { status: r.status, data: r.data, error: r.error, errorCode: r.errorCode, attempts: r.attempts, stale };
    },
    async claim(k, redo = false) {
      const r = rows.get(id(k));
      const t = now();
      const lease = t + config.leaseSeconds * 1000;
      if (!r) {
        rows.set(id(k), { status: "pending", data: null, error: null, errorCode: null, attempts: 1, leaseUntil: lease, readyAt: 0, updatedAt: t });
        return true;
      }
      const takeOver =
        (r.status === "pending" && r.leaseUntil < t) ||
        (r.status === "error" && r.updatedAt < t - config.retryAfterErrorSeconds * 1000 && r.attempts < config.maxAttempts) ||
        (r.status === "ready" && r.readyAt < t - config.refreshAfterHours * 3600_000) ||
        (r.status === "ready" && (redo || (r.data?.v ?? 0) < DATA_VERSION));
      if (!takeOver) return false;
      Object.assign(r, { status: "pending", attempts: r.status === "ready" ? 1 : r.attempts + 1, leaseUntil: lease, error: null, errorCode: null, updatedAt: t });
      return true;
    },
    async saveReady(k, data) {
      const r = rows.get(id(k));
      if (r) Object.assign(r, { status: "ready", data, error: null, errorCode: null, attempts: 0, leaseUntil: 0, readyAt: now(), updatedAt: now() });
    },
    async saveError(k, message, code) {
      const r = rows.get(id(k));
      if (!r) return;
      const t = now();
      if (r.data) Object.assign(r, { status: "ready", readyAt: t - config.refreshAfterHours * 3600_000 + config.retryAfterErrorSeconds * 1000 });
      else r.status = "error";
      Object.assign(r, { error: message, errorCode: code, leaseUntil: 0, updatedAt: t });
    },
    async resetAttempts(k) {
      const r = rows.get(id(k));
      if (r?.status === "error") r.attempts = 0;
    },
    async recordUsage() {},
    async ping() {
      return true;
    },
  };
}

// One store per server instance (module scope survives between requests on a warm instance).
// Keyed by DATA_VERSION so a code reload in dev with a new data shape starts a fresh store instead of reusing old code.
const g = globalThis as unknown as Record<string, Store | undefined>;
const slot = `__xwStore_v${DATA_VERSION}`;
export const store: Store = (g[slot] ??= config.databaseUrl ? postgresStore(config.databaseUrl) : memoryStore());
