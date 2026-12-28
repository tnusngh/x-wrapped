// Payments. India pays in ₹ through Razorpay, everyone else in $ through Dodo Payments.
// Both use the company's own hosted page: no card or UPI details ever touch this site.
// A payment only counts once THEIR API says so (checkPaid); what the browser says is never trusted.
// Docs: razorpay.com/docs/api/payments/payment-links · docs.dodopayments.com/api-reference/checkout-sessions

import { config } from "./config";
import { orders, type Currency, type Order } from "./orders";

const RZP = process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1"; // overridable for tests (scripts/fake-pay.mjs)
const DODO = process.env.DODO_API_BASE || (config.dodoLive ? "https://live.dodopayments.com" : "https://test.dodopayments.com");

const rzpHeaders = () => ({ "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString("base64")}` });
const dodoHeaders = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${config.dodoKey}` });

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`payment API ${new URL(url).host} answered ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

/** Create the hosted payment page. Returns its address and the company's id for it. */
export async function createCheckout(orderId: string, currency: Currency, returnUrl: string): Promise<{ provider: Order["provider"]; ref: string; url: string; amount: number }> {
  if (currency === "INR") {
    const amount = Math.round(config.priceInr * 100); // paise
    const link = await call<{ id: string; short_url: string }>(`${RZP}/payment_links`, {
      method: "POST",
      headers: rzpHeaders(),
      body: JSON.stringify({ amount, currency: "INR", accept_partial: false, reference_id: orderId, description: `X Wrapped ${config.year}`, callback_url: returnUrl, callback_method: "get" }),
    });
    return { provider: "razorpay", ref: link.id, url: link.short_url, amount };
  }
  // The $ price itself is set on the product in the Dodo dashboard; PRICE_USD is what our button shows.
  const s = await call<{ session_id: string; checkout_url: string | null }>(`${DODO}/checkouts`, {
    method: "POST",
    headers: dodoHeaders(),
    body: JSON.stringify({ product_cart: [{ product_id: config.dodoProductId, quantity: 1 }], return_url: returnUrl, metadata: { order: orderId } }),
  });
  if (!s.checkout_url) throw new Error("Dodo returned no checkout_url");
  return { provider: "dodo", ref: s.session_id, url: s.checkout_url, amount: Math.round(config.priceUsd * 100) };
}

/** Is this order paid? Asks the payment company directly and remembers a yes. */
export async function checkPaid(o: Order): Promise<boolean> {
  if (o.status === "paid") return true;
  let paid: boolean;
  if (o.provider === "razorpay") {
    const l = await call<{ status: string; amount_paid: number; currency: string; reference_id?: string }>(`${RZP}/payment_links/${encodeURIComponent(o.ref)}`, { headers: rzpHeaders() });
    paid = l.status === "paid" && l.amount_paid >= o.amount && l.currency === "INR" && l.reference_id === o.id;
  } else {
    const s = await call<{ payment_status: string | null }>(`${DODO}/checkouts/${encodeURIComponent(o.ref)}`, { headers: dodoHeaders() });
    paid = s.payment_status === "succeeded";
  }
  if (paid) await orders.markPaid(o.id);
  return paid;
}
