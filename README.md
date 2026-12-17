# X Wrapped

Paste an X profile link → get a Spotify-Wrapped-style **scrapbook story** of the year: tap-through pages with checkerboard papers, taped polaroids, stickers and receipts. Pages: your profile pic polaroid, total posts (as a receipt), hours on X, word of the year, the post people loved most, your camera roll era (photos / videos / gifs + most-loved media), the funniest reply you got, your most collaborative post, your ride-or-dies (who you talk to most), who's lowkey obsessed with you (who talks to you most), your main character month + peak hour, and your X persona. Ends with a story-sized (1080×1920) share image + buttons for **X, Instagram Story and Facebook**.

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

## Turn on real X data

1. Go to https://developer.x.com, sign in, and create a Project + App.
2. Pick a plan that can **read posts**. The free tier can't read timelines. Check X's current pricing first: it's paid (a monthly tier or pay-per-use credits), and every Wrapped costs reads.
3. In your App, open **Keys and tokens** and copy the **Bearer Token**.
4. In this folder, copy `.env.example` to `.env.local` and paste the token:

   ```
   X_BEARER_TOKEN=AAAA...your token...
   ```

5. Restart `npm run dev`. The "Demo mode" badge disappears and you get real data.

**Keeping costs down:** `X_MAX_PAGES` and `X_MAX_MENTION_PAGES` in `.env.local` cap how many posts are fetched per Wrapped (defaults: 500 posts + 300 mentions). Results are also cached in memory for an hour per username. You can still force demo data any time with `/api/wrapped?username=jack&demo=1`.

**Limits of real data (worth knowing):**
- "Time spent on X" is an **estimate** from activity. X doesn't share screen time, and the app says so.
- "Funniest reply" = the most-liked reply to you containing laugh signals (😂 💀 lol lmao…).
- Peak hour is shown in UTC.
- Profile pictures come from the X API in real mode; in demo mode they're fetched from unavatar.io (public profile photo), falling back to an initial.
- Instagram has no web "share to story" link: on phones the button opens the share sheet with the image (pick Instagram → Story); on desktop it downloads the image.
- The Facebook button shares the page link, so it only shows a preview once the app is deployed (not on localhost).
- X only returns about the last 3,200 posts of an account, and private accounts can't be read.

## Deploy to Vercel (free)

1. Push this repo to GitHub (already done if you're reading this on GitHub).
2. Go to https://vercel.com → **Add New… → Project** → import the `x-wrapped` repo → **Deploy**. No settings needed.
3. Real data: in Vercel open **Project → Settings → Environment Variables**, add `X_BEARER_TOKEN` (and optionally the others from `.env.example`), then **Redeploy**.

Share links look like `https://your-app.vercel.app/?u=username` and open straight into that person's Wrapped.

## How the code is organized

```
src/
  app/
    page.tsx              the page (checks on the server whether a key is set)
    api/wrapped/route.ts  GET /api/wrapped?username=…  → the Wrapped as JSON
  lib/
    data/index.ts         picks the data source: real X API or demo  ← swap/add sources here
    data/xapi.ts          real X API v2 adapter
    data/demo.ts          fake-data generator for demo mode
    compute.ts            turns raw posts into stats + persona (shared by all sources)
    types.ts              data shapes
  components/
    App.tsx               landing → loading → story
    Landing.tsx, Loading.tsx
    Story.tsx             the full-screen scroll sections
    ShareSection.tsx      share card (PNG export), Share on X, native share
    bits.tsx              small UI helpers
```

To add another data source (a different API, a database…), write a function that returns `RawYear` (see `types.ts`) and plug it into `lib/data/index.ts`. Nothing else changes.

## Never commit secrets

`.env.local` is git-ignored. Only `.env.example` (no real values) is committed.
