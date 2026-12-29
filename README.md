# X Wrapped

**Live: https://x-wrapped-one.vercel.app** · try a shared link: https://x-wrapped-one.vercel.app/u/enoughtanu

Spotify Wrapped, but for X. Drop a username and get the year pressed onto a holographic CD, as tap-through story pages on glitter and liquid backgrounds: total posts (spec sheet), hours on X, word of the year + the topic you wouldn't shut up about, the post that ATE, the one that flopped, your camera roll era, the reply that sent you, the one that pressed you, the ratio report, your ride or dies (mutuals only), who's lowkey obsessed with you, your main character month + ghost month, and your hashtag of the year. Ends with a chunky neon story image (1080×1920) + buttons for **X, Instagram Story and Facebook**. Every page is on `/board`.

Story controls: tap right = next, tap left = back, hold = pause, arrow keys on desktop.

**Design board:** open `/board` (e.g. http://localhost:3000/board) to see every screen side by side, desktop first. Add `?u=someone` to fill it with that username.

Built with **Next.js + Tailwind**, deployable to **Vercel** for free.

> **Demo mode:** with no X API key, the app makes up realistic sample data (same username → same result; names are generic placeholders). Everything is labeled "Demo data" so nobody mistakes it for real stats. Add a key and it switches to real data automatically.

---

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000, type any username, hit **Wrap it →**.

## Turn on real X data: "Sign in with X"

Real Wrappeds come from **Sign in with X**: people tap the button, approve read-only access on X, and land on their own Wrapped a few seconds later. The site uses their login once to read their posts, then **revokes it** (it never stores the token). Typed usernames show a real Wrapped only if that person already signed in; otherwise demo data. So nobody can spend your X credits by typing random names.

1. Go to https://console.x.com (X developer console), sign in, and create an App.
2. In the App, open **User authentication settings** → **Set up**:
   - App permissions: **Read**
   - Type of App: **Web App, Automated App or Bot** (a confidential client)
   - Callback URI: `https://x-wrapped-one.vercel.app/api/auth/x/callback` (and `http://localhost:3000/api/auth/x/callback` for local testing)
   - Website URL: `https://x-wrapped-one.vercel.app`
3. Copy the **OAuth 2.0 Client ID** and **Client Secret**. (These are different from the Bearer Token.)
4. In Vercel → your project → **Settings → Environment Variables**, add `X_CLIENT_ID` and `X_CLIENT_SECRET`, then redeploy. Locally: put them in `.env.local`.
5. Add a little credit in the X console (Billing). Reads are pay-per-use: about $0.005 per post, so ~$0.25 per person at the default 50 posts.

**Keeping costs down (the defaults are set for a small first launch):**
- `X_OWN_POSTS` / `X_MENTION_POSTS` cap posts read per Wrapped (35 own posts + 15 mentions). When someone posted more than that, every page says "from ur latest 35 posts" and the month chart is hidden.
- `X_MONTHLY_FETCH_BUDGET` caps new Wrappeds per month. When it's used up, people see a friendly "we're full this month" message instead of costing more.
- Each person is fetched once and saved in the database. Repeat visits, shared links and link previews cost nothing.
- `X_PUBLIC_LOOKUPS=1` (with `X_BEARER_TOKEN`) would also fetch typed usernames from X. That costs the most; leave it off unless you mean it.

## Payments: ₹149 in India, $1.99 everywhere else

People pay first, then sign in with X, so X is never read for someone who hasn't paid. Everything goes through **Dodo Payments** (UPI and cards in India, cards elsewhere) on Dodo's own payment page; no card details touch this site. The server asks Dodo whether the money arrived; it never trusts the browser. One payment = one X account, and a failed build can be retried without paying again.

Each currency's button appears by itself once its settings are in Vercel and the site is redeployed:
1. In Dodo, create two **one-time** products: one priced **₹149 in INR** (UPI only shows for INR prices) and one priced **$1.99 in USD**.
2. Set `DODO_PAYMENTS_API_KEY`, `DODO_PRODUCT_ID_INR` and `DODO_PRODUCT_ID_USD`. Set `DODO_LIVE=1` when you switch to live keys.
3. To change a price, change it in Dodo **and** in `PRICE_INR` / `PRICE_USD` (what the button shows). Dodo's minimum is about $0.50 per payment.

**Buy me a coffee:** set `NEXT_PUBLIC_COFFEE_URL` to your tip page and redeploy; a small button appears on the home and share pages. It can't go through Dodo, which doesn't allow donations.

Until then the site is demo-only, except for `FREE_USERNAMES`, who can open `/api/auth/x/login` directly. `FREE_FOR_ALL=1` gives everyone the free "Sign in with X" button instead. Refunds are done by hand in the Dodo dashboard.

Test without real money: run `node scripts/fake-x.mjs` and `node scripts/fake-pay.mjs`, start the app with the settings at the top of those files, then `npm run test:pay`.

**Limits of real data (worth knowing):**
- "Time spent on X" is an **estimate** from activity. X doesn't share screen time, and the app says so.
- "Funniest reply" = the most-liked reply to you containing laugh signals (😂 💀 lol lmao…).
- Peak hour is shown in UTC.
- Profile pictures come from the X API in real mode; in demo mode they're fetched from unavatar.io (public profile photo), falling back to an initial.
- Instagram has no web "share to story" link: on phones the button opens the share sheet with the image (pick Instagram → Story); on desktop it downloads the image.
- The Facebook button shares the page link, so it only shows a preview once the app is deployed (not on localhost).
- X only returns about the last 3,200 posts of an account. Private accounts get a friendly "we can only wrap public accounts" message.
- "Top X% yapper" appears once `RANK_MIN_USERS` people (default 100) have a Wrapped.

## Backend: built for viral traffic

Every visit goes through the cheapest layer that can answer it. The X API is only called once per username:

```
visitor ─▶ CDN (Vercel edge)        repeat visits to a shared link are answered here, never reach the servers
        ─▶ server memory (30 s)     a hot username is served without any network call
        ─▶ Redis (Upstash)          shared cache for all servers + rate limits + X fetch slots + monthly budget
        ─▶ Postgres (Neon)          the permanent copy of every Wrapped, and the job record of every fetch
        ─▶ X API                    only for a brand-new username, in the background
```

- **One fetch per username, no matter how many people ask.** A single atomic database statement (`claim()` in `src/lib/server/db.ts`) decides which server fetches a username. Everyone else gets "pending" and checks back every 1.5 s.
- **Nobody waits on a slow request.** A new username answers `202 pending` at once; the fetch runs after the response (`after()`), and the browser checks back until it's ready.
- **Crashes heal themselves.** A fetch holds a 90-second lease. If a server dies mid-fetch, the next request takes the job over. Failed fetches retry after a pause (up to 5 times).
- **X is protected.** At most `X_MAX_CONCURRENT_FETCHES` fetches run at once across all servers. If X answers "rate limited", every fetch pauses for 15 minutes and people see "in the queue" instead of an error.
- **Your bill is protected.** `X_MONTHLY_FETCH_BUDGET` caps new fetches per month; after that people see a waitlist message, not a broken page. Usage per month is recorded in the `x_usage` table.
- **Spam is blocked.** Per visitor: 120 requests/minute and 15 new usernames per 10 minutes (both configurable).
- **Old data refreshes quietly.** After 7 days a Wrapped is re-fetched in the background while the old one keeps being served.

### Set it up (about 10 minutes, free tiers)

1. **Database:** create a free project at https://neon.tech, copy the **pooled** connection string into `.env.local` as `DATABASE_URL`, then run:
   ```
   npm run db:migrate
   ```
2. **Redis:** create a free database at https://upstash.com, copy **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN** into `.env.local`.
3. On Vercel, add the same three variables under **Settings → Environment Variables** and redeploy. (Vercel's Storage tab can also create Neon and Upstash for you and fill these in.)
4. Check it: open `/api/health`. It shows `"kind": "postgres"` and `"kind": "redis"` when both are connected.

Without these variables the app still runs, using in-memory stand-ins. That's fine on your laptop, but **not for real traffic**: each server would have its own cache and limits.

### Test the real-data path without a paid key

A pretend X server (`scripts/fake-x.mjs`) answers like the X API v2, including **Sign in with X** (authorize, token, users/me, revoke), a missing account, a private account, X's rate limit and a one-off X outage. Run it, start the app pointed at it, then run the checks:

```
npm run fake-x                                                         # terminal 1
# terminal 2 (PowerShell):
$env:X_CLIENT_ID='fake-client'; $env:X_CLIENT_SECRET='fake-secret'; $env:X_AUTH_URL='http://127.0.0.1:4010/i/oauth2/authorize'
$env:X_API_BASE='http://127.0.0.1:4010/2'; $env:X_BEARER_TOKEN='fake-token'; $env:X_PUBLIC_LOOKUPS='1'   # last line optional: also tests typed lookups
npm run build; npm start
npm run test:x                                                         # terminal 3
```

`X_API_BASE` and `X_AUTH_URL` are only for this test. Never set them in production.

### Link previews

Shared links look like `https://your-app/u/username`. When someone pastes one on X, WhatsApp, Facebook or iMessage, it shows a card with that person's CD, posts, hours on X and word of the year (`/api/og/username`, 1200×630). Previews only read Wrappeds that already exist, so they never cost X reads, and the CDN keeps finished cards for a day.

### Load test

```
npm run build
npm start
npm run loadtest                                   # in a second terminal
npm run loadtest -- https://your-app.vercel.app 500 30
```

On one laptop process (no CDN, no Redis), 200 people hammering the same viral link for 15 seconds got **5,512 answers, 0 failures**. In production the CDN answers most of those requests before they reach a server, and Vercel adds servers as traffic grows. Brand-new usernames are slower by design: they're capped by how fast X lets you read.

**The real ceiling is the X API, not the servers.** Servers, Redis and Postgres scale to millions of visits. Each new username costs X reads, and X's rate limits and pricing decide how many new Wrappeds per hour and per month you can afford. Check X's current plans before launch, and set `X_MONTHLY_FETCH_BUDGET`.

## Deploy to Vercel (free)

1. Push this repo to GitHub (already done if you're reading this on GitHub).
2. Go to https://vercel.com → **Add New… → Project** → import the `x-wrapped` repo → **Deploy**. No settings needed.
3. In Vercel open **Project → Settings → Environment Variables**, add `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` and, for real data, `X_BEARER_TOKEN` (others from `.env.example` are optional), then **Redeploy**.

Share links look like `https://your-app.vercel.app/u/username` (the older `/?u=username` still works) and open straight into that person's Wrapped.

## How the code is organized

```
src/
  app/
    page.tsx              the page (checks on the server whether a key is set)
    api/wrapped/route.ts  GET /api/wrapped?username=…  → 200 the Wrapped, or 202 pending (check back)
    api/health/route.ts   GET /api/health → are the database and Redis reachable?
    api/og/[username]/    link-preview image for shared links
    u/[username]/page.tsx the shared link: same app + per-person preview tags
    board/                /board: every screen side by side (design review)
  lib/
    data/index.ts         picks the data source: real X API or demo  ← swap/add sources here
    data/xapi.ts          real X API v2 adapter
    data/demo.ts          fake-data generator for demo mode
    server/config.ts      every backend setting (from .env)
    server/db.ts          Postgres store + atomic job claim (in-memory fallback for dev)
    server/kv.ts          Redis cache, rate limits, X fetch slots, monthly budget (in-memory fallback)
    server/pipeline.ts    the lookup flow: memory → Redis → Postgres → background X fetch
    client.ts             browser side: asks, then checks back until the Wrapped is ready
    compute.ts            turns raw posts into stats + persona (shared by all sources)
    types.ts              data shapes
  components/
    App.tsx               landing → loading → story
    Landing.tsx, Loading.tsx
    Story.tsx             the story pages (tap through, like Instagram stories)
    ShareSection.tsx      chunky share image (PNG export), X / Instagram / Facebook buttons
    kit.tsx               design pieces: artboard stage, CD, X-star, post panel, people list
    Board.tsx             the /board design review page
  lib/textures.ts         glitter + liquid backgrounds painted in the browser
```

To add another data source, write a function that returns `RawYear` (see `types.ts`) and call it from `runFetch()` in `lib/server/pipeline.ts`.

Also: `db/schema.sql` (tables), `scripts/migrate.mjs` (creates them), `scripts/loadtest.mjs` (load test), `scripts/fake-x.mjs` + `scripts/test-x.mjs` (real-data test).

When you change what a Wrapped contains, bump `DATA_VERSION` in `compute.ts`: saved results from older versions are rebuilt on their next visit instead of being served in the old shape.

## Never commit secrets

`.env.local` is git-ignored. Only `.env.example` (no real values) is committed.
