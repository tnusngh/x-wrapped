import { NextResponse, type NextRequest } from "next/server";
import { ORDER_COOKIE, orders, validOrderId } from "@/lib/server/orders";
import { checkPaid } from "@/lib/server/pay";
import { kv } from "@/lib/server/kv";

// GET /api/pay/return?order=… (the payment page sends people back here; "already paid?" uses the cookie instead)
// Asks the payment company if the money really arrived, then shows /paid, which leads to the X login.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const go = (to: string) => {
    const res = NextResponse.redirect(new URL(to, url), 303);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "anon";
  if (!(await kv.limitRequests(ip).catch(() => ({ ok: true }))).ok) return go("/?signin=busy");

  const id = url.searchParams.get("order") ?? request.cookies.get(ORDER_COOKIE)?.value;
  if (!validOrderId(id)) return go("/?signin=noorder");
  try {
    const o = await orders.get(id);
    if (!o) return go("/?signin=noorder");
    const res = go((await checkPaid(o)) ? "/paid" : "/?signin=unpaid");
    // UPI apps sometimes come back in a different browser: remember the order here too.
    res.cookies.set(ORDER_COOKIE, id, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/api", maxAge: 60 * 60 * 24 * 60 });
    return res;
  } catch (err) {
    console.error("[x-wrapped] could not check payment", err);
    return go("/?signin=paycheck");
  }
}
