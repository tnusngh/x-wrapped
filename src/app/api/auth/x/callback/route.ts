import { after, NextResponse, type NextRequest } from "next/server";
import { startSignedIn } from "@/lib/server/pipeline";
import { callbackUrl, COOKIE_PATH, exchangeCode, OAUTH_COOKIE, revoke, whoAmI } from "@/lib/server/xauth";

// The background build keeps running after the redirect; big accounts may need a while.
export const maxDuration = 60;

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

  if (me.protected) {
    after(() => revoke(token));
    return go("/?signin=private");
  }

  const outcome = await startSignedIn(me.username, token, (job) =>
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
  return go(`/u/${encodeURIComponent(me.username)}?fresh=1`);
}
