// Pretend Razorpay + Dodo for testing checkout without real money.  node scripts/fake-pay.mjs  (port 4020)
// Run the app with RAZORPAY_API_BASE=http://127.0.0.1:4020/v1 DODO_API_BASE=http://127.0.0.1:4020
//   RAZORPAY_KEY_ID=k RAZORPAY_KEY_SECRET=s DODO_PAYMENTS_API_KEY=d DODO_PRODUCT_ID=pdt_1
// GET /fake/pay?id=…[&short=1] = the customer pays (short = pays too little).
import http from "node:http";
const items = new Map();
const send = (res, status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:4020");
  let raw = ""; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : {};
  if (url.pathname === "/fake/pay") {
    const it = items.get(url.searchParams.get("id"));
    if (!it) return send(res, 404, {});
    if (it.kind === "rzp") { it.amount_paid = url.searchParams.has("short") ? 100 : it.amount; it.status = url.searchParams.has("short") ? "partially_paid" : "paid"; }
    else it.payment_status = url.searchParams.has("short") ? "failed" : "succeeded";
    return send(res, 200, { back: it.callback_url ?? it.return_url });
  }
  if (url.pathname === "/fake/count") return send(res, 200, { created: items.size });
  const rzp = url.pathname.startsWith("/v1/");
  const want = rzp ? `Basic ${Buffer.from("k:s").toString("base64")}` : "Bearer d";
  if (req.headers.authorization !== want) return send(res, 401, { error: "bad auth" });
  if (req.method === "POST" && url.pathname === "/v1/payment_links") {
    if (!Number.isInteger(body.amount) || body.amount < 100 || body.reference_id?.length > 40 || body.callback_method !== "get") return send(res, 400, { error: { code: "BAD_REQUEST_ERROR" } });
    const id = `plink_${items.size}`; items.set(id, { kind: "rzp", id, status: "created", amount_paid: 0, ...body });
    return send(res, 200, { id, short_url: `http://127.0.0.1:4020/page/${id}`, status: "created" });
  }
  if (req.method === "POST" && url.pathname === "/checkouts") {
    if (body.product_cart?.[0]?.product_id !== "pdt_1") return send(res, 422, {});
    const id = `cks_${items.size}`; items.set(id, { kind: "dodo", id, payment_status: null, ...body });
    return send(res, 200, { session_id: id, checkout_url: `http://127.0.0.1:4020/page/${id}` });
  }
  const it = items.get(url.pathname.split("/").pop());
  return it ? send(res, 200, it) : send(res, 404, {});
}).listen(4020, "127.0.0.1", () => console.log("fake payments on 4020"));
