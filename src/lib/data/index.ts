// Where data comes FROM:
// - X_BEARER_TOKEN set  → real X API (xapi.ts)
// - not set (or ?demo=1) → demo data (demo.ts)
// Caching, the database, rate limits and background fetching live in src/lib/server/ (see pipeline.ts).

import { config, modeFor } from "../server/config";
export { payOptions, signInEnabled } from "../server/config";
import type { Wrapped } from "../types";

export const WRAPPED_YEAR = config.year;

export function dataMode(forceDemo = false): Wrapped["mode"] {
  return modeFor(forceDemo);
}
