// How one lookup flows. Cheapest answer first; the X API only as a last resort, and only once per username.
//
//   1. this server's own memory (≈0 ms)      ── hot viral usernames
//   2. Redis, shared by all servers (≈1-5 ms)
//   3. Postgres, the permanent copy (≈5-20 ms)
//   4. not there yet → claim the job atomically, fetch from X in the background, answer "pending"
//      (the browser checks back every ~1.5 s; everyone asking for the same username shares that one fetch)
//
// On top of that the route sets CDN cache headers, so repeat visits to a shared link
// are answered by the edge network and never reach these servers at all.

import { computeWrapped, DATA_VERSION } from "../compute";
import { getDemoYear } from "../data/demo";
import { getXYear, XApiError } from "../data/xapi";
import type { Wrapped } from "../types";
import { config, payOptions, type Mode } from "./config";
import { store, type Key } from "./db";
import { kv } from "./kv";

export type Lookup =
  | { kind: "ready"; data: Wrapped; source: "memory" | "redis" | "db"; refreshing: boolean }
  | { kind: "pending"; retryAfter: number; queued: boolean }
  | { kind: "error"; status: number; message: string }
  | { kind: "waitlist" }
  | { kind: "limited"; retryAfter: number };

type Schedule = (job: () => Promise<void>) => void;

// Per-server micro cache: absorbs thousands of hits/second on one hot username without touching Redis.
const local = new Map<string, { at: number; data: Wrapped }>();
const LOCAL_MS = 30_000;
const rememberLocal = (key: string, data: Wrapped) => {
  if (local.size > 2_000) local.delete(local.keys().next().value!);
  local.set(key, { at: Date.now(), data });
};

const cacheKey = (k: Key) => `xw:w${DATA_VERSION}:${k.mode}:${k.year}:${k.username}`;
const POLL = 1.5;

export async function lookup(username: string, mode: Mode, ip: string, schedule: Schedule): Promise<Lookup> {
  const k: Key = { username: username.toLowerCase(), year: config.year, mode };
  const ck = cacheKey(k);

  // 1 + 2: caches
  const l = local.get(ck);
  if (l && Date.now() - l.at < LOCAL_MS) return { kind: "ready", data: l.data, source: "memory", refreshing: false };
  const cached = await kv.getCached(ck).catch(() => null);
  if (cached) {
    const data = JSON.parse(cached) as Wrapped;
    rememberLocal(ck, data);
    return { kind: "ready", data, source: "redis", refreshing: false };
  }

  // No shared database yet (no DATABASE_URL): each server only knows its own memory, so a "check back"
  // could land on a server that never heard of the job. Build it right here in this request instead.
  if (store.kind === "memory") return buildNow(k, ip);

  // 3: database
  const row = await store.get(k);

  // Saved by an older version of the app (different shape): rebuild it instead of serving it.
  if (row?.data && (row.data.v ?? 0) < DATA_VERSION) {
    await start(k, schedule, false); // claim() only takes it if nobody else is already rebuilding it
    return { kind: "pending", retryAfter: POLL, queued: false };
  }

  if (row?.data && (row.status === "ready" || row.status === "pending")) {
    let refreshing = row.status === "pending";
    if (row.stale) refreshing = (await start(k, schedule, false)) === "started" || refreshing;
    if (!refreshing) {
      rememberLocal(ck, row.data);
      await kv.setCached(ck, JSON.stringify(row.data)).catch(() => {});
    }
    return { kind: "ready", data: row.data, source: "db", refreshing };
  }

  if (row?.status === "error") {
    const code = row.errorCode ?? 500;
    if (code === 404) return { kind: "error", status: 404, message: row.error ?? "We couldn't find that account." };
    const retryable = (code === 429 || code >= 500) && row.attempts < config.maxAttempts;
    if (!retryable) return { kind: "error", status: code === 401 || code === 403 ? 503 : code, message: row.error ?? "Something broke while building this Wrapped." };
    await start(k, schedule, false); // only actually restarts once the retry pause has passed
    return { kind: "pending", retryAfter: POLL * 2, queued: true };
  }

  if (row?.status === "pending") {
    await start(k, schedule, false); // takes over only if the previous fetch died (its lease ran out)
    return { kind: "pending", retryAfter: POLL, queued: false };
  }

  // 4: brand-new username → this costs X reads, so it is rate limited per visitor
  const lim = await kv.limitNewLookups(ip);
  if (!lim.ok) return { kind: "limited", retryAfter: lim.retryAfter };
  const s = await start(k, schedule, true);
  if (s === "waitlist") return { kind: "waitlist" };
  return { kind: "pending", retryAfter: POLL, queued: s === "busy" };
}

/** Inline path for setups without a shared database: fetch, save, answer in one request. */
async function buildNow(k: Key, ip: string): Promise<Lookup> {
  const ck = cacheKey(k);
  const row = await store.get(k);
  if (row?.status === "ready" && row.data && (row.data.v ?? 0) >= DATA_VERSION && !row.stale) {
    rememberLocal(ck, row.data);
    return { kind: "ready", data: row.data, source: "memory", refreshing: false };
  }
  if (!row) {
    const lim = await kv.limitNewLookups(ip);
    if (!lim.ok) return { kind: "limited", retryAfter: lim.retryAfter };
  }
  const s = await start(k, (job) => void job(), !row);
  if (s === "waitlist") return { kind: "waitlist" };
  if (s === "busy") return { kind: "pending", retryAfter: POLL * 2, queued: true };
  // start() kicked off runFetch; wait for it (it saves into the same memory store).
  for (let i = 0; i < 400; i++) {
    const r = await store.get(k);
    if (r?.status === "ready" && r.data && (r.data.v ?? 0) >= DATA_VERSION) {
      rememberLocal(ck, r.data);
      return { kind: "ready", data: r.data, source: "memory", refreshing: false };
    }
    if (r?.status === "error") {
      const code = r.errorCode ?? 500;
      return { kind: "error", status: code === 401 || code === 403 ? 503 : code === 429 ? 503 : code, message: r.error ?? "Something broke while building this Wrapped." };
    }
    await new Promise((res) => setTimeout(res, 100));
  }
  return { kind: "pending", retryAfter: POLL, queued: false };
}

async function start(k: Key, schedule: Schedule, isNew: boolean): Promise<"started" | "busy" | "taken" | "waitlist"> {
  const usesX = k.mode === "x";
  if (usesX && !(await kv.acquireFetchSlot())) return "busy"; // all X slots in use (or cooling down) → browser retries shortly
  let handedOff = false;
  try {
    if (usesX && isNew && !(await kv.spendBudget())) return "waitlist";
    if (!(await store.claim(k))) return "taken"; // another server already owns this fetch
    handedOff = true;
    schedule(() => runFetch(k));
    return "started";
  } finally {
    if (usesX && !handedOff) await kv.releaseFetchSlot();
  }
}

async function runFetch(k: Key, token = config.xToken, posts = config.paidPosts) {
  try {
    const raw = k.mode === "x" ? await getXYear(k.username, k.year, token, posts) : await getDemoYear(k.username, k.year);
    const data = computeWrapped(raw, k.mode);
    // Ranking a capped count against full ones would be a lie, so skip it.
    if (!data.sample?.postsCapped) data.yapperRank = await kv.rankYapper(`${k.mode}:${k.year}`, k.username, data.totals.posts).catch(() => null);
    await store.saveReady(k, data);
    rememberLocal(cacheKey(k), data); // replaces an older copy after a redo
    await kv.setCached(cacheKey(k), JSON.stringify(data)).catch(() => {});
    if (k.mode === "x") await store.recordUsage(raw.posts.length + raw.mentions.length).catch(() => {});
  } catch (err) {
    const code = err instanceof XApiError ? err.status : 500;
    const message = err instanceof XApiError ? err.message : "Something broke while building this Wrapped.";
    // X said slow down: pause ALL fetches until X's limit resets (or 15 min if it didn't say).
    if (code === 429) await kv.setXCooldown(err instanceof XApiError && err.retryAfter ? err.retryAfter : 15 * 60).catch(() => {});
    if (code >= 500) console.error("[x-wrapped] fetch failed", k, err);
    await store.saveError(k, message, code).catch((e) => console.error("[x-wrapped] could not save error", e));
  } finally {
    if (k.mode === "x") await kv.releaseFetchSlot().catch(() => {});
  }
}

/**
 * Typed usernames when public lookups are off: the real Wrapped that person made by signing in, if any.
 * Never fetches from X, so it never costs anything. null = nobody signed in as them → show demo data.
 */
export async function lookupReal(username: string, justSignedIn = false): Promise<Lookup | null> {
  const k: Key = { username: username.toLowerCase(), year: config.year, mode: "x" };
  const ck = cacheKey(k);
  const l = local.get(ck);
  if (l && Date.now() - l.at < LOCAL_MS) return { kind: "ready", data: l.data, source: "memory", refreshing: false };
  const cached = await kv.getCached(ck).catch(() => null);
  if (cached) {
    const data = JSON.parse(cached) as Wrapped;
    rememberLocal(ck, data);
    return { kind: "ready", data, source: "redis", refreshing: false };
  }
  const row = await store.get(k);
  if (!row) return null;
  const fresh = row.data && (row.data.v ?? 0) >= DATA_VERSION;
  if (fresh && row.status === "ready") {
    rememberLocal(ck, row.data!);
    await kv.setCached(ck, JSON.stringify(row.data)).catch(() => {});
    return { kind: "ready", data: row.data!, source: "db", refreshing: false };
  }
  // Being redone, or the redo failed: keep showing the good one we have.
  if (fresh) return { kind: "ready", data: row.data!, source: "db", refreshing: row.status === "pending" };
  if (row.status === "pending") return { kind: "pending", retryAfter: POLL, queued: false }; // their first build is running
  // They just signed in (maybe paid): say it failed instead of quietly showing them demo data.
  if (row.status === "error" && justSignedIn) return { kind: "error", status: 502, message: "X glitched while we built urs 😭 if u paid, ur payment is saved: tap “already paid” in 2 min." };
  return null;
}

/**
 * "Sign in with X": build the signed-in person's own Wrapped with THEIR token (in the background).
 *   exists   → already have a fresh one, nothing spent
 *   started  → building (or already building)
 *   busy     → too many builds right now / retry pause after an error
 *   waitlist → this month's budget of new Wrappeds is used up (never for people who already paid)
 */
export async function startSignedIn(username: string, token: string, opts: { paid: boolean; posts: { own: number; mentions: number } }, schedule: Schedule): Promise<"exists" | "started" | "busy" | "waitlist"> {
  const k: Key = { username: username.toLowerCase(), year: config.year, mode: "x" };
  const row = await store.get(k);
  // Only read part of the year last time, and may read more now (the owner)? Then it's worth doing again.
  const redo = !!row?.data?.sample?.postsCapped && row.data.sample.posts < opts.posts.own;
  if (row?.status === "ready" && row.data && (row.data.v ?? 0) >= DATA_VERSION && !row.stale && !redo) return "exists";
  if (row?.status === "error") await store.resetAttempts(k);
  if (!(await kv.acquireFetchSlot())) return "busy";
  let handedOff = false;
  try {
    // Taken = someone is building it right now. A crashed build (its lease ran out) is taken over here.
    if (row?.status === "pending" && !(await store.claim(k))) return "started";
    if (row?.status !== "pending") {
      if (!row && !(await kv.spendBudget(opts.paid))) return "waitlist"; // only brand-new Wrappeds count toward the budget
      if (!(await store.claim(k, redo))) return "busy";
    }
    handedOff = true;
    local.delete(cacheKey(k));
    schedule(() => runFetch(k, token, opts.posts));
    return "started";
  } finally {
    if (!handedOff) await kv.releaseFetchSlot();
  }
}

/** Does this person already have a Wrapped (finished or being built)? Then they never need to pay again. */
export async function hasWrapped(username: string): Promise<boolean> {
  const row = await store.get({ username: username.toLowerCase(), year: config.year, mode: "x" });
  return row?.status === "ready" && !!row.data && (row.data.v ?? 0) >= DATA_VERSION;
}

/** Read a finished Wrapped if we already have one. Never starts a fetch (used by link previews). */
export async function peek(username: string, mode: Mode): Promise<Wrapped | null> {
  const k: Key = { username: username.toLowerCase(), year: config.year, mode };
  const ck = cacheKey(k);
  const l = local.get(ck);
  if (l) return l.data;
  const cached = await kv.getCached(ck).catch(() => null);
  if (cached) return JSON.parse(cached) as Wrapped;
  const row = await store.get(k).catch(() => null);
  return row?.data && (row.data.v ?? 0) >= DATA_VERSION ? row.data : null;
}

export async function health() {
  const [db, cache] = await Promise.all([store.ping().catch(() => false), kv.ping().catch(() => false)]);
  return { ok: db && cache, database: { kind: store.kind, ok: db }, cache: { kind: kv.kind, ok: cache }, xApi: config.xToken ? "configured" : "demo mode", signIn: config.xClientId ? "on" : "off", payments: payOptions() ?? "off", dodoMode: config.dodoLive ? "live" : "test", publicLookups: config.publicLookups };
}
