import { NextResponse } from "next/server";
import { config } from "@/lib/server/config";
import { kv } from "@/lib/server/kv";
import { authorizeUrl, callbackUrl, COOKIE_PATH, newLogin, OAUTH_COOKIE } from "@/lib/server/xauth";

// GET /api/auth/x/login → sends the visitor to X to approve read-only access, then X sends them to /callback.
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!config.xClientId) return NextResponse.redirect(new URL("/?signin=off", url));
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "anon";
  const rl = await kv.limitRequests(ip).catch(() => ({ ok: true }));
  if (!rl.ok) return NextResponse.redirect(new URL("/?signin=busy", url));

  const { state, verifier, challenge } = newLogin();
  const res = NextResponse.redirect(authorizeUrl(callbackUrl(request), state, challenge));
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "lax",
    path: COOKIE_PATH,
    maxAge: 600,
  });
  return res;
}
