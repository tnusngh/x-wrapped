// Pretend Dodo Payments for testing checkout without real money.  node scripts/fake-pay.mjs  (port 4020)
// Run the app with DODO_API_BASE=http://127.0.0.1:4020 DODO_PAYMENTS_API_KEY=d DODO_PRODUCT_ID_INR=pdt_inr DODO_PRODUCT_ID_USD=pdt_usd
// GET /fake/pay?id=…[&short=1] = the customer pays (short = the payment fails).
import http from "node:http";
const items = new Map();
let nostyle = false; // GET /fake/nostyle = refuse custom colors from now on
const send = (res, status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:4020");
  let raw = ""; for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : {};
  if (url.pathname === "/fake/pay") {
    const it = items.get(url.searchParams.get("id"));
    if (!it) return send(res, 404, {});
    it.payment_status = url.searchParams.has("short") ? "failed" : "succeeded";
    return send(res, 200, { back: it.return_url });
  }
  if (url.pathname === "/fake/count") return send(res, 200, { created: items.size, styled: [...items.values()].every((i) => i.customization?.theme === "dark") });
  if (url.pathname === "/fake/nostyle") { nostyle = true; return send(res, 200, {}); }
  if (req.headers.authorization !== "Bearer d") return send(res, 401, { error: "bad auth" });
  if (req.method === "POST" && url.pathname === "/checkouts") {
    if (nostyle && body.customization) return send(res, 422, { message: "bad theme" });
    const product = body.product_cart?.[0]?.product_id;
    if (!["pdt_inr", "pdt_usd"].includes(product)) return send(res, 422, {});
    const id = `cks_${product.slice(4)}_${items.size}`; items.set(id, { id, payment_status: null, ...body });
    return send(res, 200, { session_id: id, checkout_url: `http://127.0.0.1:4020/page/${id}` });
  }
  const it = items.get(url.pathname.split("/").pop());
  return it ? send(res, 200, it) : send(res, 404, {});
}).listen(4020, "127.0.0.1", () => console.log("fake payments on 4020"));
