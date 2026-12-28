// Redis (Upstash): the fast layer in front of the database, shared by every server.
//  - hot cache of finished Wrappeds (most visits never touch Postgres)
//  - per-visitor rate limits (stops spam and bots)
//  - a global cap on how many X fetches run at once, plus a cooldown when X says "slow down"
//  - the monthly X budget counter (shows a waitlist instead of a surprise bill)
// Without UPSTASH_REDIS_REST_URL it falls back to in-memory versions on each server (dev only).

import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { config } from "./config";

type Limit = { ok: boolean; retryAfter: number };

export interface KV {
  kind: "redis" | "memory";
  getCached(key: string): Promise<string | null>;
  setCached(key: string, value: string): Promise<void>;
  limitRequests(ip: string): Promise<Limit>;
  limitNewLookups(ip: string): Promise<Limit>;
  /** Take one of the global fetch slots. Returns false if all are busy or X asked us to cool down. */
  acquireFetchSlot(): Promise<boolean>;
  releaseFetchSlot(): Promise<void>;
  setXCooldown(seconds: number): Promise<void>;
  /** Record someone's post count and return how they rank ("top X%"), or null while too few people are ranked. */
  rankYapper(board: string, member: string, posts: number): Promise<{ topPercent: number; among: number } | null>;
  /** Count one new X fetch against this month's budget. False = budget used up. force = already paid for: count it, never refuse. */
  spendBudget(force?: boolean): Promise<boolean>;
  /** Is there budget left? Asked before taking money. */
  hasBudget(): Promise<boolean>;
  ping(): Promise<boolean>;
}

const month = () => new Date().toISOString().slice(0, 7);
// "top X%": how many people posted MORE than you, as a share of everyone. Rounded up so nobody is "top 0%".
const toRank = (above: number, among: number) =>
  among < config.rankMinUsers ? null : { topPercent: Math.max(1, Math.ceil(((above + 1) / among) * 100)), among };
const SLOT_KEY = "xw:x:inflight";
const COOLDOWN_KEY = "xw:x:cooldown";

function redisKV(): KV {
  const redis = new Redis({ url: config.redisUrl, token: config.redisToken });
  const perMin = new Ratelimit({ redis, prefix: "xw:rl:req", limiter: Ratelimit.slidingWindow(config.requestsPerIpPerMin, "60 s"), ephemeralCache: new Map() });
  const newLookups = new Ratelimit({ redis, prefix: "xw:rl:new", limiter: Ratelimit.slidingWindow(config.newLookupsPerIpPer10Min, "600 s"), ephemeralCache: new Map() });
  const toLimit = (r: { success: boolean; reset: number }): Limit => ({ ok: r.success, retryAfter: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) });

  return {
    kind: "redis",
    getCached: (key) => redis.get<string>(key).then((v) => (v == null ? null : typeof v === "string" ? v : JSON.stringify(v))),
    async setCached(key, value) {
      await redis.set(key, value, { ex: config.redisTtlSeconds });
    },
    limitRequests: async (ip) => toLimit(await perMin.limit(ip)),
    limitNewLookups: async (ip) => toLimit(await newLookups.limit(ip)),
    async acquireFetchSlot() {
      if (await redis.exists(COOLDOWN_KEY)) return false;
      const n = await redis.incr(SLOT_KEY);
      await redis.expire(SLOT_KEY, config.leaseSeconds * 2); // a crashed server can't leak slots forever
      if (n > config.maxConcurrentFetches) {
        await redis.decr(SLOT_KEY);
        return false;
      }
      return true;
    },
    async releaseFetchSlot() {
      const n = await redis.decr(SLOT_KEY);
      if (n < 0) await redis.set(SLOT_KEY, 0);
    },
    async setXCooldown(seconds) {
      await redis.set(COOLDOWN_KEY, 1, { ex: Math.max(5, seconds) });
    },
    async rankYapper(board, member, posts) {
      const key = `xw:rank:${board}`;
      await redis.zadd(key, { score: posts, member });
      const [among, above] = await Promise.all([redis.zcard(key), redis.zcount(key, `(${posts}`, "+inf")]);
      return toRank(above, among);
    },
    async hasBudget() {
      return !config.monthlyFetchBudget || Number((await redis.get(`xw:budget:${month()}`)) ?? 0) < config.monthlyFetchBudget;
    },
    async spendBudget(force = false) {
      if (!config.monthlyFetchBudget) return true;
      const key = `xw:budget:${month()}`;
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, 60 * 60 * 24 * 40);
      if (n > config.monthlyFetchBudget && !force) {
        await redis.decr(key);
        return false;
      }
      return true;
    },
    async ping() {
      return (await redis.ping()) === "PONG";
    },
  };
}

function memoryKV(): KV {
  const cache = new Map<string, { v: string; exp: number }>();
  const hits = new Map<string, number[]>();
  let inflight = 0;
  let cooldownUntil = 0;
  const budget = new Map<string, number>();
  const boards = new Map<string, Map<string, number>>();
  const slide = (key: string, max: number, windowMs: number): Limit => {
    const t = Date.now();
    const list = (hits.get(key) ?? []).filter((x) => x > t - windowMs);
    if (list.length >= max) return { ok: false, retryAfter: Math.ceil((list[0] + windowMs - t) / 1000) };
    list.push(t);
    hits.set(key, list);
    if (hits.size > 50_000) hits.clear(); // keep memory bounded
    return { ok: true, retryAfter: 0 };
  };

  return {
    kind: "memory",
    async getCached(key) {
      const e = cache.get(key);
      if (!e || e.exp < Date.now()) return null;
      return e.v;
    },
    async setCached(key, value) {
      if (cache.size > 5_000) cache.delete(cache.keys().next().value!);
      cache.set(key, { v: value, exp: Date.now() + config.redisTtlSeconds * 1000 });
    },
    limitRequests: async (ip) => slide(`r:${ip}`, config.requestsPerIpPerMin, 60_000),
    limitNewLookups: async (ip) => slide(`n:${ip}`, config.newLookupsPerIpPer10Min, 600_000),
    async acquireFetchSlot() {
      if (Date.now() < cooldownUntil || inflight >= config.maxConcurrentFetches) return false;
      inflight++;
      return true;
    },
    async releaseFetchSlot() {
      inflight = Math.max(0, inflight - 1);
    },
    async setXCooldown(seconds) {
      cooldownUntil = Date.now() + seconds * 1000;
    },
    async rankYapper(board, member, posts) {
      const m = boards.get(board) ?? new Map<string, number>();
      m.set(member, posts);
      boards.set(board, m);
      let above = 0;
      for (const v of m.values()) if (v > posts) above++;
      return toRank(above, m.size);
    },
    async hasBudget() {
      return !config.monthlyFetchBudget || (budget.get(month()) ?? 0) < config.monthlyFetchBudget;
    },
    async spendBudget(force = false) {
      if (!config.monthlyFetchBudget) return true;
      const n = (budget.get(month()) ?? 0) + 1;
      if (n > config.monthlyFetchBudget && !force) return false;
      budget.set(month(), n);
      return true;
    },
    async ping() {
      return true;
    },
  };
}

const g = globalThis as unknown as { __xwKV?: KV };
export const kv: KV = (g.__xwKV ??= config.redisUrl && config.redisToken ? redisKV() : memoryKV());
