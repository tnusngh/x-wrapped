// Payments, all through Dodo Payments: ₹ (UPI, cards) for India, $ for everyone else.
// Uses Dodo's own hosted page: no card or UPI details ever touch this site.
// A payment only counts once Dodo's API says so (checkPaid); what the browser says is never trusted.
// Docs: docs.dodopayments.com/api-reference/checkout-sessions

import { config } from "./config";
import { orders, type Currency, type Order } from "./orders";

const DODO = process.env.DODO_API_BASE || (config.dodoLive ? "https://live.dodopayments.com" : "https://test.dodopayments.com"); // overridable for tests (scripts/fake-pay.mjs)
const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${config.dodoKey}` });

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`payment API ${new URL(url).host} answered ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

/** Dodo's page in our colors (same values as globals.css). */
const LOOK = {
  theme: "dark",
  theme_config: {
    dark: {
      bg_primary: "#0a0a0a",
      bg_secondary: "#1a1a1a",
      border_primary: "#c9ccd1",
      border_secondary: "#3a3d42",
      text_primary: "#ecebe4",
      text_secondary: "#a6abb3",
      button_primary: "#c9b8ff",
      button_primary_hover: "#ddd2ff",
      button_text_primary: "#0a0a0a",
      input_focus_border: "#c9b8ff",
    },
    font_weight: "bold",
    pay_button_text: "Press my CD",
    radius: "2px",
  },
};

/** Create the hosted payment page. Returns its address and Dodo's id for it. */
export async function createCheckout(orderId: string, currency: Currency, returnUrl: string): Promise<{ provider: Order["provider"]; ref: string; url: string; amount: number }> {
  // One product per currency. The real price is set on the product in the Dodo dashboard;
  // PRICE_INR / PRICE_USD are what our button shows, so keep them the same.
  const cart = { product_cart: [{ product_id: config.dodoProducts[currency], quantity: 1 }], return_url: returnUrl, metadata: { order: orderId } };
  const open = (body: object) => call<{ session_id: string; checkout_url: string | null }>(`${DODO}/checkouts`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
  // If Dodo ever refuses our styling (422), sell with their plain page rather than not at all.
  const s = await open({ ...cart, minimal_address: true, customization: LOOK }).catch((err) => {
    if (!/ answered 422:/.test(String(err))) throw err;
    console.error("[x-wrapped] Dodo refused our checkout styling, using the plain page", err);
    return open(cart);
  });
  if (!s.checkout_url) throw new Error("Dodo returned no checkout_url");
  return { provider: "dodo", ref: s.session_id, url: s.checkout_url, amount: Math.round((currency === "INR" ? config.priceInr : config.priceUsd) * 100) };
}

/** Is this order paid? Asks Dodo directly and remembers a yes. */
export async function checkPaid(o: Order): Promise<boolean> {
  if (o.status === "paid") return true;
  const s = await call<{ payment_status: string | null }>(`${DODO}/checkouts/${encodeURIComponent(o.ref)}`, { headers: headers() });
  const paid = s.payment_status === "succeeded";
  if (paid) await orders.markPaid(o.id);
  return paid;
}
