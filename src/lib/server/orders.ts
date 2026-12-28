// Orders: one row per checkout. An order pays for ONE person's Wrapped.
//   created → paid (confirmed with the payment company, never from the browser) → used_by = the X account it was spent on
// Once used it still works for that same account, so a failed build can be retried without paying again.

import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { config } from "./config";

export type Currency = "INR" | "USD";
export type Order = { id: string; provider: "razorpay" | "dodo"; ref: string; currency: Currency; amount: number; status: "created" | "paid"; usedBy: string | null };

interface Orders {
  create(o: Pick<Order, "id" | "provider" | "ref" | "currency" | "amount">): Promise<void>;
  get(id: string): Promise<Order | null>;
  markPaid(id: string): Promise<void>;
  /** Atomically spend a paid order on this X account. False = not paid, or already spent on someone else. */
  spend(id: string, username: string): Promise<boolean>;
}

export const ORDER_COOKIE = "xw_order";
export const newOrderId = () => randomBytes(16).toString("hex"); // unguessable: knowing it is what proves it's yours
export const validOrderId = (id: string | null | undefined): id is string => /^[a-f0-9]{32}$/.test(id ?? "");

function postgresOrders(url: string): Orders {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  // Creates its own table on first use (same as db/schema.sql), so payments can be switched on without a manual step.
  const table = () =>
    (ready ??= sql
      .query(
        `CREATE TABLE IF NOT EXISTS orders (
          id text PRIMARY KEY, provider text NOT NULL, ref text NOT NULL, currency text NOT NULL, amount int NOT NULL,
          status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid')), used_by text,
          created_at timestamptz NOT NULL DEFAULT now(), paid_at timestamptz, used_at timestamptz)`,
      )
      .catch((e) => {
        ready = null;
        throw e;
      }));
  const q = async (text: string, params: unknown[]) => {
    await table();
    return (await sql.query(text, params)) as Record<string, unknown>[];
  };
  return {
    async create(o) {
      await q("INSERT INTO orders (id, provider, ref, currency, amount) VALUES ($1, $2, $3, $4, $5)", [o.id, o.provider, o.ref, o.currency, o.amount]);
    },
    async get(id) {
      const [r] = await q("SELECT id, provider, ref, currency, amount, status, used_by FROM orders WHERE id = $1", [id]);
      return r ? ({ ...r, usedBy: r.used_by ?? null } as unknown as Order) : null;
    },
    async markPaid(id) {
      await q("UPDATE orders SET status = 'paid', paid_at = now() WHERE id = $1 AND status = 'created'", [id]);
    },
    async spend(id, username) {
      const rows = await q(
        `UPDATE orders SET used_by = $2, used_at = COALESCE(used_at, now())
         WHERE id = $1 AND status = 'paid' AND (used_by IS NULL OR used_by = $2) RETURNING id`,
        [id, username.toLowerCase()],
      );
      return rows.length > 0;
    },
  };
}

function memoryOrders(): Orders {
  const m = new Map<string, Order>();
  return {
    async create(o) {
      m.set(o.id, { ...o, status: "created", usedBy: null });
    },
    get: async (id) => m.get(id) ?? null,
    async markPaid(id) {
      const o = m.get(id);
      if (o) o.status = "paid";
    },
    async spend(id, username) {
      const o = m.get(id), u = username.toLowerCase();
      if (!o || o.status !== "paid" || (o.usedBy && o.usedBy !== u)) return false;
      o.usedBy = u;
      return true;
    },
  };
}

const g = globalThis as unknown as { __xwOrders?: Orders };
export const orders: Orders = (g.__xwOrders ??= config.databaseUrl ? postgresOrders(config.databaseUrl) : memoryOrders());
