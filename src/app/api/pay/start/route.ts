import { NextResponse, type NextRequest } from "next/server";
import { config, payOptions } from "@/lib/server/config";
import { kv } from "@/lib/server/kv";
import { newOrderId, ORDER_COOKIE, orders, validOrderId } from "@/lib/server/orders";
import { checkPaid, createCheckout } from "@/lib/server/pay";

// POST /api/pay/start (form field currency=INR|USD) → the hosted payment page → /api/pay/return → /paid
export async function POST(request: NextRequest) {
  const url = new URL(request.url);
  const go = (to: string | URL) => {
    const res = NextResponse.redirect(new URL(to, url), 303);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };
  const form = await request.formData().catch(() => null);
  const currency = form?.get("currency") === "INR" ? "INR" : "USD";
  if (!payOptions()?.[currency]) return go("/?signin=off");

  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "anon";
  if (!(await kv.limitNewLookups(`pay:${ip}`).catch(() => ({ ok: true }))).ok) return go("/?signin=busy");

  try {
    // Already paid and not used yet? Don't charge twice: carry on to /paid (then the X login).
    const old = request.cookies.get(ORDER_COOKIE)?.value;
    if (validOrderId(old)) {
      const o = await orders.get(old);
      if (o && !o.usedBy && (await checkPaid(o).catch(() => false))) return go("/paid");
    }
    // Never sell a Wrapped we can't make: check this month's X budget BEFORE taking money.
    if (!(await kv.hasBudget())) return go("/?signin=waitlist");

    const id = newOrderId();
    const c = await createCheckout(id, currency, `${config.siteUrl || url.origin}/api/pay/return?order=${id}`);
    await orders.create({ id, provider: c.provider, ref: c.ref, currency, amount: c.amount });
    const res = go(c.url);
    setOrderCookie(res, id, url);
    return res;
  } catch (err) {
    console.error("[x-wrapped] could not start checkout", err);
    return go("/?signin=payfail");
  }
}

function setOrderCookie(res: NextResponse, id: string, url: URL) {
  res.cookies.set(ORDER_COOKIE, id, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/api", maxAge: 60 * 60 * 24 * 60 });
}
