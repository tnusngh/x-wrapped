// Hammers a running server to see how it holds up.  Start the app first (npm run build && npm start), then:
//   npm run loadtest                       → local server, 200 connections, 20 s
//   npm run loadtest -- https://your-site.vercel.app 500 30
// Scenario A: everyone opens the SAME viral link (cache path).
// Scenario B: everyone enters a DIFFERENT new username (fetch path, demo mode only: it would cost X reads in real mode).
import autocannon from "autocannon";

const [base = "http://localhost:3000", conns = "200", secs = "20"] = process.argv.slice(2);
const connections = Number(conns), duration = Number(secs);

function run(title, opts) {
  return new Promise((resolve) => {
    const inst = autocannon({ connections, duration, ...opts }, (err, r) => {
      if (err) throw err;
      const ok = r["2xx"], other = r.non2xx;
      console.log(`\n${title}`);
      console.log(`  requests/sec  avg ${Math.round(r.requests.average)}   max ${r.requests.max}`);
      console.log(`  latency ms    p50 ${r.latency.p50}   p99 ${r.latency.p99}   max ${r.latency.max}`);
      console.log(`  responses     2xx ${ok}   other ${other}   errors ${r.errors}   timeouts ${r.timeouts}`);
      resolve(r);
    });
    autocannon.track(inst, { renderProgressBar: false, renderResultsTable: false, renderLatencyTable: false });
  });
}

// Warm the viral username first so scenario A measures the cached path.
for (let i = 0; i < 20; i++) {
  const r = await fetch(`${base}/api/wrapped?username=viral_user&demo=1`);
  if (r.status === 200) break;
  await new Promise((s) => setTimeout(s, 500));
}

await run(`A) ${connections} people opening the same viral link for ${duration}s`, {
  url: `${base}/api/wrapped?username=viral_user&demo=1`,
});

let n = 0;
await run(`B) ${connections} people each entering a new username for ${duration}s`, {
  url: base,
  requests: [{ method: "GET", setupRequest: (req) => ({ ...req, path: `/api/wrapped?username=u${Date.now() % 1e6}_${n++ % 99999}&demo=1`, headers: { ...req.headers, "x-real-ip": `10.0.${n % 250}.${(n >> 8) % 250}` } }) }],
});
