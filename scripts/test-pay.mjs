// End-to-end payment test: node scripts/test-pay.mjs [http://localhost:3000]. Needs fake-x.mjs and fake-pay.mjs running (see both for settings).
const BASE = process.argv[2] ?? "http://localhost:3000", X = "http://127.0.0.1:4010", PAY = "http://127.0.0.1:4020";
let failed = 0;
const ok = (c, m) => { console.log(`${c ? "✓" : "✗"} ${m}`); if (!c) failed++; };
const json = async (u) => (await fetch(u)).json();
const xReads = async () => Object.entries((await json(`${X}/stats`)).byPath).filter(([p]) => /tweets|mentions/.test(p)).reduce((n, [, v]) => n + v, 0);

// A tiny browser: keeps cookies, never follows redirects by itself.
function browser(ip) {
  const jar = {};
  return async (url, init = {}) => {
    const res = await fetch(new URL(url, BASE), { redirect: "manual", ...init, headers: { "x-real-ip": ip, ...(init.headers ?? {}), cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ") } });
    for (const c of res.headers.getSetCookie()) { const [k, v] = c.split(";")[0].split("="); if (v) jar[k] = v; else delete jar[k]; }
    return { status: res.status, to: res.headers.get("location") ?? "" };
  };
}
const buy = (b, currency) => b("/api/pay/start", { method: "POST", body: new URLSearchParams({ currency }) });
async function login(b, as) {
  await fetch(`${X}/fake/login?as=${as}`);
  const l = await b("/api/auth/x/login");
  const back = (await fetch(l.to, { redirect: "manual" })).headers.get("location");
  return (await b(back)).to;
}
async function result(name) {
  for (let i = 0; i < 30; i++) {
    const r = await fetch(`${BASE}/api/wrapped?username=${name}&fresh=1`);
    const body = await r.json();
    if (r.status !== 202) return { status: r.status, body };
    await new Promise((s) => setTimeout(s, 500));
  }
  return { status: 0 };
}

const h = await json(`${BASE}/api/health`);
ok(h.payments?.INR === "₹149" && h.payments?.USD === "$1.99", `prices are on: ${JSON.stringify(h.payments)}`);

const a = browser("10.0.0.1");
let r = await buy(a, "INR");
const inr = r.to.split("/").pop();
ok(/cks_inr_/.test(inr), "₹ opens a Dodo page for the ₹ product");
r = await a("/api/pay/return");
ok(/signin=unpaid/.test(r.to), "coming back without paying gets nothing");
await fetch(`${PAY}/fake/pay?id=${inr}&short=1`);
ok(/signin=unpaid/.test((await a("/api/pay/return")).to), "a failed payment gets nothing");
let before = await xReads();
ok(/signin=needpay/.test(await login(a, "sneakycat")), "signing in with an unpaid order is refused");
ok((await xReads()) === before, "…and X posts were never read (costs nothing)");

const { back } = await json(`${PAY}/fake/pay?id=${inr}`);
const other = browser("10.0.0.2"); // UPI apps may come back in a different browser
r = await other(back);
ok(/\/paid$/.test(r.to), "after paying, our “paid” page (even in another browser)");
const created = (await json(`${PAY}/fake/count`)).created;
r = await buy(other, "INR");
ok(/\/paid$/.test(r.to) && (await json(`${PAY}/fake/count`)).created === created, "pressing pay again doesn't charge twice");
ok(/signin=private/.test(await login(other, "privateacct")), "private account is refused, payment kept");
ok(/\/u\/payercat\?fresh=1$/.test(await login(other, "payercat")), "paid + signed in → their own page");
const w = await result("payercat");
ok(w.status === 200 && w.body.mode === "x", `their real Wrapped is ready (${w.status}, ${w.body?.mode})`);
ok(w.body.totals.posts + w.body.totals.reposts === 35 && w.body.sample?.posts === 35 && w.body.sample?.replies === 15 && w.body.sample?.postsCapped, `read exactly 35 posts + 15 replies, and says so (${JSON.stringify(w.body.sample)})`);
ok(/signin=needpay/.test(await login(other, "friendcat")), "one payment can't be reused for a second account");
before = await xReads();
ok(/\/u\/payercat/.test(await login(browser("10.0.0.3"), "payercat")) && (await xReads()) === before, "they can sign in again later for free, nothing re-read");

const d = browser("10.0.0.4");
r = await buy(d, "USD");
const cks = r.to.split("/").pop();
ok(/cks_usd_/.test(cks), "$ opens a Dodo page for the $ product");
await fetch(`${PAY}/fake/pay?id=${cks}&short=1`);
ok(/signin=unpaid/.test((await d("/api/pay/return")).to), "failed Dodo payment gets nothing");
await fetch(`${PAY}/fake/pay?id=${cks}`);
ok(/\/paid$/.test((await d("/api/pay/return?status=succeeded")).to), "Dodo payment is confirmed");
const race = await Promise.all([login(d, "dollarcat"), result("dollarcat").then(() => "")]);
ok(/\/u\/dollarcat/.test(race[0]), "Dodo customer gets their Wrapped");

ok(/signin=noorder/.test((await browser("10.0.0.5")("/api/pay/return?order=" + "f".repeat(32))).to), "made-up order ids are refused");
ok(/\/u\/enoughtanu/.test(await login(browser("10.0.0.6"), "enoughtanu")), "the owner gets in free");
const own = await result("enoughtanu");
ok(own.body?.totals?.posts + own.body?.totals?.reposts === 300 && !own.body.sample, `…and reads the whole year (${own.body?.totals?.posts + own.body?.totals?.reposts} posts)`);
ok((await json(`${PAY}/fake/count`)).styled, "Dodo's page is asked to use our colors");
await fetch(`${PAY}/fake/nostyle`);
ok(/cks_inr_/.test((await buy(browser("10.0.0.7"), "INR")).to), "if Dodo refuses the styling, checkout still opens");
console.log(failed ? `\n${failed} check(s) failed` : "\nall payment checks passed");
process.exit(failed ? 1 : 0);
