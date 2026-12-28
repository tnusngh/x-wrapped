import { after } from "next/server";
import { kv } from "@/lib/server/kv";
import { lookup, lookupReal, type Lookup } from "@/lib/server/pipeline";
import { config, modeFor } from "@/lib/server/config";

// The background fetch runs after the response is sent; it may need a while for big accounts.
export const maxDuration = 60;

// GET /api/wrapped?username=jack          → 200 with the Wrapped, or 202 "pending" (check back in retryAfter seconds)
// GET /api/wrapped?username=jack&demo=1   → always demo data
// Other answers: 400 bad username · 404 account not found · 429 slow down · 503 waitlist (monthly X budget used up)
export async function GET(request: Request) {
  const url = new URL(request.url);
  const username = (url.searchParams.get("username") ?? "").trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9_]{1,15}$/.test(username)) {
    return json({ error: "That doesn't look like an X username (letters, numbers, _ — max 15)." }, 400);
  }

  const ip = clientIp(request);
  const rl = await kv.limitRequests(ip).catch(() => ({ ok: true, retryAfter: 0 })); // if Redis hiccups, don't block real people
  if (!rl.ok) return json({ status: "limited", error: "Slow down bestie, try again in a moment.", retryAfter: rl.retryAfter }, 429, { "Retry-After": String(rl.retryAfter) });

  try {
    const forceDemo = url.searchParams.get("demo") === "1";
    // Public lookups off (default): a typed username shows the real Wrapped only if that person signed in
    // with X; otherwise demo data. Nobody can spend the X budget by typing random names.
    let r: Lookup | null = !forceDemo && !config.publicLookups ? await lookupReal(username, url.searchParams.has("fresh")) : null;
    r ??= await lookup(username, modeFor(forceDemo), ip, (job) => after(job));
    switch (r.kind) {
      case "ready":
        return json(r.data, 200, {
          // The CDN keeps this answer and serves the next visitors itself; viral links barely touch the servers.
          // Demo answers are only cached briefly: if that person signs in, their real one should show up fast.
          "Cache-Control": r.refreshing ? "no-store" : `public, max-age=0, s-maxage=${r.data.mode === "demo" ? Math.min(30, config.cdnSeconds) : config.cdnSeconds}, stale-while-revalidate=${r.data.mode === "demo" ? 60 : 86400}`,
          "X-Wrapped-Source": r.source,
        });
      case "pending":
        return json({ status: "pending", queued: r.queued, retryAfter: r.retryAfter }, 202, { "Retry-After": String(Math.ceil(r.retryAfter)) });
      case "limited":
        return json({ status: "limited", error: "Too many new lookups from you. Try again in a few minutes.", retryAfter: r.retryAfter }, 429, { "Retry-After": String(r.retryAfter) });
      case "waitlist":
        return json({ status: "waitlist", error: "We're at capacity this month. Your Wrapped is on the waitlist, check back soon." }, 503);
      case "error":
        return json({ status: "error", error: r.message }, r.status);
    }
  } catch (err) {
    console.error("[x-wrapped] lookup failed", err);
    return json({ status: "error", error: "Our servers are busy. Try again in a few seconds.", retryAfter: 3 }, 503, { "Retry-After": "3" });
  }
}

function json(body: unknown, status: number, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function clientIp(req: Request) {
  return req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "anon";
}
