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
const FAKE = "http://127.0.0.1:4010";

// ---- Sign in with X (always) ----
async function signIn(as) {
  await fetch(`${FAKE}/fake/login?as=${as}`);
  const login = await fetch(`${BASE}/api/auth/x/login`, { redirect: "manual" });
  const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
  const toX = await fetch(login.headers.get("location"), { redirect: "manual" });
  const back = toX.headers.get("location");
  const cb = await fetch(back, { redirect: "manual", headers: { cookie } });
  return { loginStatus: login.status, cookie, back, cb: cb.status, location: cb.headers.get("location") ?? "" };
}
ok(health.signIn === "on", `health says Sign in with X is on (${health.signIn})`);
const s = await signIn("signedincat");
ok(s.loginStatus === 307 || s.loginStatus === 302, `login sends people to X (${s.loginStatus})`);
ok(/xw_oauth=/.test(s.cookie), "login keeps the PKCE secret in a cookie");
ok(/\/u\/signedincat\?fresh=1$/.test(s.location), `after approving, they land on their own page (${s.location})`);
const mine = await wrapped("signedincat");
ok(mine.status === 200 && mine.body?.mode === "x", `their REAL Wrapped is ready (status ${mine.status}, mode ${mine.body?.mode})`);
ok(mine.body?.totals?.posts > 0, `signed-in Wrapped counted posts: ${mine.body?.totals?.posts}`);
await new Promise((r) => setTimeout(r, 500));
ok((await (await fetch(`${FAKE}/stats`)).json()).revoked >= 1, "the X login is revoked after building (we don't keep access)");
const s2 = await signIn("signedincat");
ok(/\/u\/signedincat/.test(s2.location), "signing in again reuses the saved Wrapped");
const bad = await fetch(s2.back ?? `${BASE}/api/auth/x/callback?code=x&state=y`, { redirect: "manual" }); // no cookie
ok(/signin=expired/.test(bad.headers.get("location") ?? ""), `login without its cookie is refused (${bad.headers.get("location")})`);
const cancel = await fetch(`${BASE}/api/auth/x/callback?error=access_denied`, { redirect: "manual" });
ok(/signin=cancelled/.test(cancel.headers.get("location") ?? ""), "pressing Cancel on X comes back with a friendly message");

if (!health.publicLookups) {
  const stranger = await wrapped("randomstranger");
  ok(stranger.status === 200 && stranger.body?.mode === "demo", `typed username that never signed in → demo, costs nothing (${stranger.body?.mode})`);
  console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
  process.exit(failed ? 1 : 0);
}

// ---- Typed usernames fetched from X (only when X_PUBLIC_LOOKUPS=1) ----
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
// The owner's partial Wrapped is redone with the whole year when they sign in again.
const part = await wrapped("enoughtanu");
ok(part.body?.sample?.postsCapped && part.body.sample.posts === 200, `first read is only part of the year (${part.body?.sample?.posts})`);
await signIn("enoughtanu");
let whole;
for (let i = 0; i < 30; i++) {
  whole = await (await fetch(`${BASE}/api/wrapped?username=enoughtanu&fresh=1`)).json();
  if (!whole.sample) break;
  await new Promise((r) => setTimeout(r, 500));
}
ok(!whole.sample && whole.totals?.posts + whole.totals?.reposts === 300, `owner signing in again reads the whole year (${whole.totals?.posts + whole.totals?.reposts})`);

const page = await (await fetch(`${BASE}/u/buildercat`, { headers: { "user-agent": "Twitterbot/1.0" } })).text();
ok(/og:image[^>]+\/api\/og\/buildercat/.test(page), "shared link page has the preview image tag");

// Last: rate limit. After this, X fetches pause until X's reset time.
const rl = await wrapped("ratelimited");
ok(rl.status === 0 || rl.status === 202 || rl.status === 503, `X rate limit → people wait in the queue, nothing crashes (${rl.status})`);

const stats = await (await fetch("http://127.0.0.1:4010/stats")).json();
console.log(`\nX API calls made: ${stats.total}`, stats.byPath);
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
