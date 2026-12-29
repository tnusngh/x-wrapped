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

  // Shown publicly on the contact, refund and privacy pages.
  supportEmail: process.env.SUPPORT_EMAIL || "",
  supportX: process.env.SUPPORT_X || "enoughtanu",

  // Payments, through Dodo Payments. Each currency switches on when its product id is set.
  dodoKey: process.env.DODO_PAYMENTS_API_KEY || "",
  dodoProducts: { INR: process.env.DODO_PRODUCT_ID_INR || "", USD: process.env.DODO_PRODUCT_ID_USD || "" },
  dodoLive: process.env.DODO_LIVE === "1", // off = Dodo's test mode (no real money)
  priceInr: num(process.env.PRICE_INR, 149), // both must match the prices in the Dodo dashboard
  priceUsd: num(process.env.PRICE_USD, 1.99),
  // Who can sign in without paying: these X accounts, or everyone if FREE_FOR_ALL=1.
  freeUsernames: (process.env.FREE_USERNAMES ?? "enoughtanu").toLowerCase().split(/[\s,]+/).filter(Boolean),
  freeForAll: process.env.FREE_FOR_ALL === "1",

  // How many posts one Wrapped reads from X. This IS the cost: about $0.005 per post.
  paidPosts: { own: num(process.env.X_OWN_POSTS, 35), mentions: num(process.env.X_MENTION_POSTS, 15) },
  // FREE_USERNAMES: the whole year (3,200 is the most X gives). Only for the app owner's own account, which X bills ~5x cheaper.
  freePosts: { own: num(process.env.X_OWNER_POSTS, 3200), mentions: num(process.env.X_OWNER_MENTIONS, 300) },

  // How long one fetch may hold the job before another server may take over (a crashed fetch heals itself).
  leaseSeconds: num(process.env.FETCH_LEASE_SECONDS, 90),
  // A finished Wrapped is refreshed in the background after this many hours (old data keeps being served meanwhile).
  refreshAfterHours: num(process.env.REFRESH_AFTER_HOURS, 24 * 7),
  // A failed fetch can be retried after this many seconds, up to maxAttempts times.
  retryAfterErrorSeconds: num(process.env.RETRY_AFTER_ERROR_SECONDS, 120),
  maxAttempts: num(process.env.MAX_FETCH_ATTEMPTS, 5),

  // Protecting the X API (the expensive, rate-limited part).
  maxConcurrentFetches: num(process.env.X_MAX_CONCURRENT_FETCHES, 25), // across ALL servers
  monthlyFetchBudget: num(process.env.X_MONTHLY_FETCH_BUDGET, 20), // new Wrappeds per month from X (about $0.25 each when paid); 0 = no limit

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
/** The free "Sign in with X" button. Hidden unless FREE_FOR_ALL=1; FREE_USERNAMES can still use /api/auth/x/login. */
export const signInEnabled = () => Boolean(config.xClientId) && config.freeForAll;

export type PayOptions = { INR?: string; USD?: string };
/** Prices to show, per currency that is ready to take money. null = payments are off. */
export function payOptions(): PayOptions | null {
  if (!config.xClientId || config.freeForAll) return null; // nothing to deliver, or nothing to charge for
  if (process.env.VERCEL && !config.databaseUrl) return null; // orders must be stored somewhere permanent
  const o: PayOptions = {};
  if (config.dodoKey && config.dodoProducts.INR) o.INR = `₹${config.priceInr}`;
  if (config.dodoKey && config.dodoProducts.USD) o.USD = `$${config.priceUsd}`;
  return o.INR || o.USD ? o : null;
}
