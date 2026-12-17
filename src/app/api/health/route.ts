import { connection } from "next/server";
import { health } from "@/lib/server/pipeline";

// GET /api/health → is the database and cache reachable? Point an uptime monitor here.
export async function GET() {
  await connection(); // check live on every request, never at build time
  const h = await health();
  return Response.json(h, { status: h.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
