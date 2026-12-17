// "Sign in with X" (OAuth 2.0 Authorization Code + PKCE). We only ask to READ: tweet.read + users.read.
// The access token is used once to build that person's Wrapped, then revoked. It is never stored.

import { createHash, randomBytes } from "node:crypto";
import { config } from "./config";

const AUTH_URL = process.env.X_AUTH_URL || "https://x.com/i/oauth2/authorize"; // overridable for tests (fake X server)
const API = process.env.X_API_BASE || "https://api.x.com/2";
const SCOPES = "tweet.read users.read";
export const OAUTH_COOKIE = "xw_oauth";
export const COOKIE_PATH = "/api/auth/x";

const b64url = (b: Buffer) => b.toString("base64url");

export function newLogin() {
  const verifier = b64url(randomBytes(32));
  return { state: b64url(randomBytes(16)), verifier, challenge: b64url(createHash("sha256").update(verifier).digest()) };
}

export function callbackUrl(req: Request) {
  return `${config.siteUrl || new URL(req.url).origin}/api/auth/x/callback`;
}

export function authorizeUrl(redirectUri: string, state: string, challenge: string) {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: config.xClientId,
    redirect_uri: redirectUri,
    scope: SCOPES,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return `${AUTH_URL}?${q}`;
}

function clientHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  // Confidential clients (Web App type in the X console) authenticate with Basic auth; public clients don't.
  if (config.xClientSecret) h.Authorization = `Basic ${Buffer.from(`${config.xClientId}:${config.xClientSecret}`).toString("base64")}`;
  return h;
}

export async function exchangeCode(code: string, verifier: string, redirectUri: string): Promise<string> {
  const res = await fetch(`${API}/oauth2/token`, {
    method: "POST",
    headers: clientHeaders(),
    body: new URLSearchParams({ code, grant_type: "authorization_code", redirect_uri: redirectUri, code_verifier: verifier, client_id: config.xClientId }),
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; error?: string };
  if (!res.ok || !body.access_token) throw new Error(`X token exchange failed (${res.status} ${body.error ?? ""})`);
  return body.access_token;
}

export async function whoAmI(token: string): Promise<{ username: string; protected: boolean }> {
  const res = await fetch(`${API}/users/me?user.fields=protected`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) });
  const body = (await res.json().catch(() => ({}))) as { data?: { username: string; protected?: boolean } };
  if (!res.ok || !body.data?.username) throw new Error(`X users/me failed (${res.status})`);
  return { username: body.data.username, protected: Boolean(body.data.protected) };
}

/** Log the site out of their X account again: we don't keep access after building the Wrapped. */
export async function revoke(token: string) {
  await fetch(`${API}/oauth2/revoke`, {
    method: "POST",
    headers: clientHeaders(),
    body: new URLSearchParams({ token, token_type_hint: "access_token", client_id: config.xClientId }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {});
}
