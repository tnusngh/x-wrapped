// Every tuning knob for the backend, read once from the environment (see .env.example).
// Defaults are safe for local development: no database or Redis needed.

const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) ? Number(v) : d);

export const config = {
  year: num(process.env.WRAPPED_YEAR, 2026),

  // Services. Each is optional: without it the app falls back to in-memory versions (fine for dev, not for prod).
  // Neon via Vercel sets DATABASE_URL (or POSTGRES_URL); Upstash via Vercel sets KV_REST_API_URL / KV_REST_API_TOKEN.
  databaseUrl: process.env.DATABASE_URL || process.env.POSTGRES_URL || "",
  redisUrl: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "",
  redisToken: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "",
  xToken: process.env.X_BEARER_TOKEN || "",

  // "Sign in with X" (OAuth 2.0). People wrap their OWN account with their own login, which X bills
  // at the normal rate (the cheap "owned reads" rate is only for the app owner's own account). Client ID/Secret come from the X developer console (User authentication settings).
  xClientId: process.env.X_CLIENT_ID || "",
  xClientSecret: process.env.X_CLIENT_SECRET || "",
  // Off (default): typed usernames never cost X reads. They show a real Wrapped only if that person
  // already signed in, otherwise demo data. "1" = typed usernames fetch from X with X_BEARER_TOKEN (costly).
  publicLookups: process.env.X_PUBLIC_LOOKUPS === "1",
  // Public address of the site, used for the X login callback. Optional: defaults to the request's own origin.
  siteUrl: (process.env.SITE_URL || "").replace(/\/$/, ""),

  // How long one fetch may hold the job before another server may take over (a crashed fetch heals itself).
  leaseSeconds: num(process.env.FETCH_LEASE_SECONDS, 90),
  // A finished Wrapped is refreshed in the background after this many hours (old data keeps being served meanwhile).
  refreshAfterHours: num(process.env.REFRESH_AFTER_HOURS, 24 * 7),
  // A failed fetch can be retried after this many seconds, up to maxAttempts times.
  retryAfterErrorSeconds: num(process.env.RETRY_AFTER_ERROR_SECONDS, 120),
  maxAttempts: num(process.env.MAX_FETCH_ATTEMPTS, 5),

  // Protecting the X API (the expensive, rate-limited part).
  maxConcurrentFetches: num(process.env.X_MAX_CONCURRENT_FETCHES, 25), // across ALL servers
  monthlyFetchBudget: num(process.env.X_MONTHLY_FETCH_BUDGET, 20), // new Wrappeds per month from X (about $1.50 each); 0 = no limit

  // Protecting the site from spam (per visitor IP).
  newLookupsPerIpPer10Min: num(process.env.RATE_NEW_LOOKUPS_PER_10MIN, 15),
  requestsPerIpPerMin: num(process.env.RATE_REQUESTS_PER_MIN, 120),

  // "top X% of yappers" only shows once this many people have a Wrapped.
  rankMinUsers: num(process.env.RANK_MIN_USERS, 100),

  // Caching: how long a finished Wrapped lives in Redis, and how long the CDN may serve it without asking.
  redisTtlSeconds: num(process.env.CACHE_TTL_SECONDS, 60 * 60 * 6),
  cdnSeconds: num(process.env.CDN_CACHE_SECONDS, 300),
};

export type Mode = "demo" | "x";
export const modeFor = (forceDemo: boolean): Mode => (!forceDemo && config.xToken && config.publicLookups ? "x" : "demo");
export const signInEnabled = () => Boolean(config.xClientId);
