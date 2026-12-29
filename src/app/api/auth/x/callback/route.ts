import { after, NextResponse, type NextRequest } from "next/server";
import { config } from "@/lib/server/config";
import { ORDER_COOKIE, orders, validOrderId } from "@/lib/server/orders";
import { hasWrapped, startSignedIn } from "@/lib/server/pipeline";
import { callbackUrl, COOKIE_PATH, exchangeCode, OAUTH_COOKIE, revoke, whoAmI } from "@/lib/server/xauth";

// The background build keeps running after the redirect; big accounts may need a while.
export const maxDuration = 120;

// GET /api/auth/x/callback?code=…&state=… (X sends people here after they approve)
// → builds their real Wrapped in the background with their own token, then revokes the token,
//   and sends them to /u/theirname (which shows "building…" until it's ready).
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const go = (path: string) => {
    const res = NextResponse.redirect(new URL(path, url));
    res.headers.set("Cache-Control", "no-store");
    res.cookies.set(OAUTH_COOKIE, "", { path: COOKIE_PATH, maxAge: 0 });
    return res;
  };

  if (url.searchParams.get("error")) return go("/?signin=cancelled"); // they pressed Cancel on X
  const [state, verifier] = (request.cookies.get(OAUTH_COOKIE)?.value ?? "").split(".");
  const code = url.searchParams.get("code");
  if (!state || !verifier || !code || state !== url.searchParams.get("state")) return go("/?signin=expired");

  let token: string;
  let me: { username: string; protected: boolean };
  try {
    token = await exchangeCode(code, verifier, callbackUrl(request));
    me = await whoAmI(token);
  } catch (err) {
    console.error("[x-wrapped] sign in failed", err);
    return go("/?signin=failed");
  }

  const theirs = `/u/${encodeURIComponent(me.username)}?fresh=1`;
  const vip = config.freeUsernames.includes(me.username.toLowerCase());
  const free = vip || config.freeForAll;
  // Paying customers keep the Wrapped they bought: signing in again just opens it.
  if (!free && (await hasWrapped(me.username).catch(() => false))) {
    after(() => revoke(token));
    return go(theirs);
  }

  if (me.protected) {
    after(() => revoke(token));
    return go("/?signin=private");
  }

  // Not free? Spend their paid order on this account. No paid order = we never read their posts from X.
  if (!free) {
    const order = request.cookies.get(ORDER_COOKIE)?.value;
    const ok = validOrderId(order) && (await orders.spend(order, me.username).catch((err) => (console.error("[x-wrapped] could not spend order", err), false)));
    if (!ok) {
      after(() => revoke(token));
      return go("/?signin=needpay");
    }
  }

  const outcome = await startSignedIn(me.username, token, { paid: !free, posts: vip ? config.freePosts : config.paidPosts }, (job) =>
    after(async () => {
      try {
        await job();
      } finally {
        await revoke(token);
      }
    }),
  ).catch((err) => {
    console.error("[x-wrapped] could not start signed-in build", err);
    return "busy" as const;
  });

  if (outcome !== "started") after(() => revoke(token)); // nothing to build with it
  if (outcome === "waitlist") return go("/?signin=waitlist");
  if (outcome === "busy") return go("/?signin=busy");
  return go(theirs);
}
