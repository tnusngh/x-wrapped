// A pretend X API v2 server for testing the REAL-data path without a paid key.
//   node scripts/fake-x.mjs            (listens on http://127.0.0.1:4010/2)
// Then run the app with X_BEARER_TOKEN=fake-token and X_API_BASE=http://127.0.0.1:4010/2.
//
// Special usernames: ghost (doesn't exist), privateacct (protected), ratelimited (429), flaky (one 503, then fine).
//
// "Sign in with X" too: run the app with X_CLIENT_ID=fake-client X_CLIENT_SECRET=fake-secret
// X_AUTH_URL=http://127.0.0.1:4010/i/oauth2/authorize. POST /fake/login?as=name picks who "approves".

import http from "node:http";

const PORT = Number(process.env.FAKE_X_PORT ?? 4010);
const TOKEN = "fake-token";
const FRIENDS = ["alexkim", "mayapatel", "jordanlee", "rohanmehta", "sarahwu", "danielcruz", "ninashah"];
const YEAR = new Date().getUTCFullYear();
const calls = { total: 0, byPath: {}, revoked: 0 };
let loginAs = "signedincat";
const codes = new Map(); // code → { name, challenge }
const readBody = (req) => new Promise((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => r(new URLSearchParams(b))); });
let flakyFailed = false;

const user = (name) => ({ id: `u_${name}`, username: name, name: name[0].toUpperCase() + name.slice(1), protected: name === "privateacct", profile_image_url: `https://pbs.twimg.com/profile_images/fake/${name}_normal.jpg`, public_metrics: { followers_count: 1234, following_count: 321 } });
const usersIncl = FRIENDS.map(user);
const iso = (i, n) => new Date(Date.UTC(YEAR, 0, 1) + ((i + 0.5) / n) * (Date.now() - 86400_000 * 3 - Date.UTC(YEAR, 0, 1))).toISOString();

function ownTweets(name, page) {
  const out = [], media = [];
  for (let j = 0; j < 100; j++) {
    const i = page * 100 + j, f = FRIENDS[i % FRIENDS.length];
    const kind = i % 10;
    const t = { id: `t_${name}_${i}`, created_at: iso(i, 300), author_id: `u_${name}`, public_metrics: { like_count: (i * 37) % 400, retweet_count: i % 13, reply_count: i % 9, quote_count: i % 3 } };
    if (kind < 4) {
      t.text = `@${f} ${i % 7 === 0 ? "bro what are we doing here" : "this is so real"}`;
      t.in_reply_to_user_id = `u_${f}`;
      t.referenced_tweets = [{ type: "replied_to", id: `x${i}` }];
      t.entities = { mentions: [{ username: f }] };
    } else if (kind === 4) {
      t.text = `RT @${f}: shipping on a friday`;
      t.referenced_tweets = [{ type: "retweeted", id: `r${i}` }];
      t.public_metrics = { like_count: 0, retweet_count: 0, reply_count: 0, quote_count: 0 };
    } else {
      t.text = `ai agents are eating my weekends again #buildinpublic ${i}`;
      t.entities = { hashtags: [{ tag: "buildinpublic" }] };
      if (kind === 9) {
        t.attachments = { media_keys: [`m${i}`] };
        media.push({ media_key: `m${i}`, type: i % 20 === 9 ? "video" : "photo", url: `https://pbs.twimg.com/media/fake${i}.jpg`, preview_image_url: `https://pbs.twimg.com/media/fake${i}_p.jpg` });
      }
      if (i === 55) t.public_metrics = { like_count: 2, retweet_count: 0, reply_count: 40, quote_count: 5 }; // a ratio
    }
    out.push(t);
  }
  return { data: out, includes: { users: usersIncl, media }, meta: page < 2 ? { next_token: `p${page + 1}` } : {} };
}

function mentions(name, page) {
  const out = [];
  for (let j = 0; j < 100; j++) {
    const i = page * 100 + j, f = FRIENDS[(i * 3) % FRIENDS.length];
    out.push({ id: `m_${name}_${i}`, created_at: iso(i, 200), author_id: `u_${f}`, in_reply_to_user_id: `u_${name}`, text: `@${name} ${i % 11 === 0 ? "LMAO i'm crying 😭" : "agreed"}`, public_metrics: { like_count: i % 50, retweet_count: 0, reply_count: 1, quote_count: 0 }, entities: { mentions: [{ username: name }] }, referenced_tweets: [{ type: "replied_to", id: `t${i}` }] });
  }
  return { data: out, includes: { users: usersIncl }, meta: page < 1 ? { next_token: `p${page + 1}` } : {} };
}

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(body));
};

http
  .createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    calls.total++;
    const key = url.pathname.replace(/u_\w+|by\/username\/\w+/, ":id");
    calls.byPath[key] = (calls.byPath[key] ?? 0) + 1;
    if (url.pathname === "/stats") return send(res, 200, calls);

    // --- OAuth 2.0 (Sign in with X) ---
    if (url.pathname === "/fake/login") {
      loginAs = url.searchParams.get("as") ?? loginAs;
      return send(res, 200, { loginAs });
    }
    if (url.pathname === "/i/oauth2/authorize") {
      const p = url.searchParams;
      if (p.get("client_id") !== "fake-client" || p.get("code_challenge_method") !== "S256" || !p.get("scope")?.includes("tweet.read")) return send(res, 400, { error: "invalid_request" });
      const code = `code_${Math.random().toString(36).slice(2)}`;
      codes.set(code, { name: loginAs, challenge: p.get("code_challenge") });
      res.writeHead(302, { location: `${p.get("redirect_uri")}?code=${code}&state=${encodeURIComponent(p.get("state"))}` });
      return res.end();
    }
    if (url.pathname === "/2/oauth2/token" && req.method === "POST") {
      return void readBody(req).then(async (b) => {
        const basic = `Basic ${Buffer.from("fake-client:fake-secret").toString("base64")}`;
        const c = codes.get(b.get("code"));
        const { createHash } = await import("node:crypto");
        const challengeOk = c && createHash("sha256").update(b.get("code_verifier") ?? "").digest("base64url") === c.challenge;
        if (req.headers.authorization !== basic || !challengeOk) return send(res, 400, { error: "invalid_grant" });
        codes.delete(b.get("code"));
        send(res, 200, { token_type: "bearer", access_token: `fake-user-${c.name}`, scope: "tweet.read users.read", expires_in: 7200 });
      });
    }
    if (url.pathname === "/2/oauth2/revoke" && req.method === "POST") {
      calls.revoked++;
      return send(res, 200, { revoked: true });
    }
    const auth = req.headers.authorization ?? "";
    if (auth !== `Bearer ${TOKEN}` && !auth.startsWith("Bearer fake-user-")) return send(res, 401, { title: "Unauthorized" });
    if (url.pathname === "/2/users/me") return send(res, 200, { data: user(auth.slice("Bearer fake-user-".length)) });
    const page = Number((url.searchParams.get("pagination_token") ?? "p0").slice(1));

    const size = Number(url.searchParams.get("max_results") ?? 10);
    const trim = (p) => (size < p.data.length ? { ...p, data: p.data.slice(0, size), meta: { next_token: "p1" } } : p);
    let m;
    if ((m = url.pathname.match(/^\/2\/users\/by\/username\/(\w+)$/))) {
      const name = m[1].toLowerCase();
      if (name === "ghost") return send(res, 200, { errors: [{ title: "Not Found Error", detail: "Could not find user" }] });
      if (name === "ratelimited") return send(res, 429, { title: "Too Many Requests" }, { "x-rate-limit-reset": String(Math.floor(Date.now() / 1000) + 90) });
      if (name === "flaky" && !flakyFailed) {
        flakyFailed = true;
        return send(res, 503, { title: "Service Unavailable" });
      }
      return send(res, 200, { data: user(name) });
    }
    if ((m = url.pathname.match(/^\/2\/users\/u_(\w+)\/tweets$/))) return send(res, 200, trim(ownTweets(m[1], page)));
    if ((m = url.pathname.match(/^\/2\/users\/u_(\w+)\/mentions$/))) return send(res, 200, trim(mentions(m[1], page)));
    send(res, 404, { title: "Not Found" });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`fake X API on http://127.0.0.1:${PORT}/2`));
