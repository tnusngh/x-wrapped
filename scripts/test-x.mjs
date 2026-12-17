// End-to-end test of the REAL-data path against the fake X server.
// 1) node scripts/fake-x.mjs   2) start the app with X_BEARER_TOKEN=fake-token X_API_BASE=http://127.0.0.1:4010/2
// 3) node scripts/test-x.mjs [http://localhost:3000]

const BASE = process.argv[2] ?? "http://localhost:3000";
let failed = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "✓" : "✗"} ${msg}`);
  if (!cond) failed++;
};

async function wrapped(u, ip = `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`) {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${BASE}/api/wrapped?username=${u}`, { headers: { "x-real-ip": ip } });
    const body = await res.json();
    if (res.status !== 202) return { status: res.status, body };
    await new Promise((r) => setTimeout(r, (body.retryAfter ?? 1.5) * 1000));
  }
  return { status: 0, body: null };
}

const health = await (await fetch(`${BASE}/api/health`)).json();
ok(health.xApi === "configured", `health says the X API is configured (${health.xApi})`);

const a = await wrapped("buildercat");
ok(a.status === 200, `real-data Wrapped is ready (status ${a.status})`);
const d = a.body?.data ?? a.body;
ok(d?.mode === "x", `mode is "x" (got ${d?.mode})`);
ok(d?.totals?.posts > 0, `counted posts: ${d?.totals?.posts}`);
ok(d?.totals?.reposts > 0, `counted reposts: ${d?.totals?.reposts}`);
ok(d?.media?.photos > 0 && d?.media?.gallery?.length > 0, `photos found (${d?.media?.photos}) with real image links`);
ok(d?.mutualTop5?.length >= 2, `ride or dies are mutuals (${d?.mutualTop5?.length})`);
ok(d?.mutualTop5?.every((p) => p.avatar?.includes("_bigger")), "ride or dies have profile pictures");
ok(!!d?.ratioPost, "found the ratio post");
ok(!!d?.pressed, `found the one that pressed u (@${d?.pressed?.target?.username})`);
ok(!!d?.funniestReply?.text?.includes("😭"), "funniest reply has laugh energy");
ok(d?.topic?.name?.includes("agents"), `topic: ${d?.topic?.name}`);
ok(d?.profile?.avatar?.includes("_400x400"), "profile picture is the big version");

const again = await fetch(`${BASE}/api/wrapped?username=buildercat`);
ok(again.status === 200 && /s-maxage/.test(again.headers.get("cache-control") ?? ""), "second visit is cached for the CDN");

const ghost = await wrapped("ghost");
ok(ghost.status === 404, `missing account → 404 (${ghost.status}: ${ghost.body?.error})`);
const priv = await wrapped("privateacct");
ok(priv.status === 404 && /private/.test(priv.body?.error ?? ""), `private account → friendly message (${priv.body?.error})`);
const flaky = await wrapped("flaky");
ok(flaky.status === 200, `X hiccup (503) is retried and succeeds (${flaky.status})`);

const og = await fetch(`${BASE}/api/og/buildercat`);
ok(og.status === 200 && og.headers.get("content-type") === "image/png", `link preview image renders (${og.status}, ${og.headers.get("content-type")})`);
const page = await (await fetch(`${BASE}/u/buildercat`, { headers: { "user-agent": "Twitterbot/1.0" } })).text();
ok(/og:image[^>]+\/api\/og\/buildercat/.test(page), "shared link page has the preview image tag");

// Last: rate limit. After this, X fetches pause until X's reset time.
const rl = await wrapped("ratelimited");
ok(rl.status === 0 || rl.status === 202 || rl.status === 503, `X rate limit → people wait in the queue, nothing crashes (${rl.status})`);

const stats = await (await fetch("http://127.0.0.1:4010/stats")).json();
console.log(`\nX API calls made: ${stats.total}`, stats.byPath);
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
