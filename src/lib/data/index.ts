// The one place that decides WHERE data comes from.
// - X_BEARER_TOKEN set  → real X API (xapi.ts)
// - not set (or ?demo=1) → demo data (demo.ts)
// To add another source later (a different API, a cache, a database), write a function that returns
// RawYear and add it here. The rest of the app never needs to change.

import { computeWrapped } from "../compute";
import type { Wrapped } from "../types";
import { getDemoYear } from "./demo";
import { getXYear } from "./xapi";

export const WRAPPED_YEAR = Number(process.env.WRAPPED_YEAR ?? 2026);

// Small in-memory cache so the same username doesn't cost API reads twice within an hour.
const cache = new Map<string, { at: number; data: Wrapped }>();
const HOUR = 60 * 60 * 1000;

export function dataMode(forceDemo = false): Wrapped["mode"] {
  return !forceDemo && process.env.X_BEARER_TOKEN ? "x" : "demo";
}

export async function getWrapped(username: string, opts: { forceDemo?: boolean } = {}): Promise<Wrapped> {
  const mode = dataMode(opts.forceDemo);
  const key = `${mode}:${username.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < HOUR) return hit.data;

  const raw = mode === "x" ? await getXYear(username, WRAPPED_YEAR, process.env.X_BEARER_TOKEN!) : await getDemoYear(username, WRAPPED_YEAR);
  const data = computeWrapped(raw, mode);
  cache.set(key, { at: Date.now(), data });
  return data;
}
