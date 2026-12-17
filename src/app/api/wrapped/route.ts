import { getWrapped } from "@/lib/data";
import { XApiError } from "@/lib/data/xapi";

// GET /api/wrapped?username=jack        → real data if X_BEARER_TOKEN is set, else demo
// GET /api/wrapped?username=jack&demo=1 → always demo
export async function GET(request: Request) {
  const url = new URL(request.url);
  const username = (url.searchParams.get("username") ?? "").trim().replace(/^@/, "");

  if (!/^[A-Za-z0-9_]{1,15}$/.test(username)) {
    return Response.json({ error: "That doesn't look like an X username (letters, numbers, _ — max 15)." }, { status: 400 });
  }

  try {
    const data = await getWrapped(username, { forceDemo: url.searchParams.get("demo") === "1" });
    return Response.json(data);
  } catch (err) {
    if (err instanceof XApiError) return Response.json({ error: err.message }, { status: err.status });
    console.error(err);
    return Response.json({ error: "Something broke while building your Wrapped. Try again." }, { status: 500 });
  }
}
