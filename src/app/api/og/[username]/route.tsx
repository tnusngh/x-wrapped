import { bestWords } from "@/lib/words";
import { ImageResponse } from "next/og";
import { modeFor } from "@/lib/server/config";
import { peek } from "@/lib/server/pipeline";

// Link-preview image for /u/username (1200×630). Uses the saved Wrapped if there is one,
// otherwise a generic "get urs" card. Never starts an X fetch, so previews cost nothing.

const VALID = /^[A-Za-z0-9_]{1,15}$/;

// The display font, fetched once per server from Google Fonts (TTF) and kept in memory. Falls back to the built-in font.
let fontPromise: Promise<ArrayBuffer | null> | null = null;
function unbounded() {
  fontPromise ??= (async () => {
    try {
      const css = await (await fetch("https://fonts.googleapis.com/css2?family=Unbounded:wght@900", { signal: AbortSignal.timeout(3000) })).text();
      const url = css.match(/src: url\(([^)]+)\) format\('(?:truetype|opentype)'\)/)?.[1];
      if (!url) return null;
      return await (await fetch(url, { signal: AbortSignal.timeout(3000) })).arrayBuffer();
    } catch {
      return null;
    }
  })();
  return fontPromise.then((f) => {
    if (!f) fontPromise = null; // try again next time
    return f;
  });
}

/** Fetch the profile picture ourselves so a deleted or broken one just leaves the CD blank instead of failing the image. */
async function asDataUrl(url?: string): Promise<string | undefined> {
  if (!url) return undefined;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpe?g)/.test(type)) return undefined;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 1_500_000) return undefined;
    return `data:${type.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch {
    return undefined;
  }
}
const fmt = (n: number) => (n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}K` : n.toLocaleString("en"));

export async function GET(_req: Request, ctx: RouteContext<"/api/og/[username]">) {
  const raw = decodeURIComponent((await ctx.params).username);
  const username = VALID.test(raw) ? raw : null;
  const data = username ? await peek(username, modeFor(false)).catch(() => null) : null;

  const tile = (label: string, value: string) => (
    <div style={{ display: "flex", flexDirection: "column", background: "#fff", border: "6px solid #0a0a0a", boxShadow: "8px 8px 0 #0a0a0a", padding: "14px 22px", minWidth: 220 }}>
      <div style={{ fontSize: 16, letterSpacing: 3, color: "#0a0a0a" }}>{label}</div>
      <div style={{ fontSize: 44, fontWeight: 900, color: "#0a0a0a", lineHeight: 1.1 }}>{value}</div>
    </div>
  );

  const [avatar, font] = await Promise.all([asDataUrl(data?.profile.avatar), unbounded()]);
  const img = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 48,
          gap: 48,
          alignItems: "center",
          background: "radial-gradient(circle at 20% 20%, #ffe600 0%, transparent 35%), radial-gradient(circle at 80% 30%, #00f0ff 0%, transparent 40%), radial-gradient(circle at 60% 90%, #ff6a00 0%, transparent 45%), linear-gradient(135deg, #ff3df0, #ff0f7b)",
          fontFamily: font ? "Unbounded" : "sans-serif",
        }}
      >
        {/* the CD */}
        <div style={{ display: "flex", width: 420, height: 420, borderRadius: 999, alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 30% 25%, #ffffff 0%, transparent 30%), linear-gradient(135deg, #f5b3ff 0%, #a9f0ff 30%, #e8ffa3 55%, #ffc49a 78%, #b9b3ff 100%)", border: "6px solid #0a0a0a", flexShrink: 0 }}>
          <div style={{ display: "flex", width: 210, height: 210, borderRadius: 999, overflow: "hidden", border: "4px solid #fff", background: "linear-gradient(160deg,#c9b8f5,#ff9ec9)", alignItems: "center", justifyContent: "center" }}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} width={210} height={210} alt="" style={{ objectFit: "cover" }} />
            ) : (
              <div style={{ display: "flex", width: 40, height: 40, borderRadius: 999, background: "#fff" }} />
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22, flex: 1 }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", background: "#fff", border: "6px solid #0a0a0a", boxShadow: "8px 8px 0 #0a0a0a", padding: "6px 22px", fontSize: 42, fontWeight: 900, color: "#0a0a0a", transform: "rotate(-3deg)" }}>X WRAPPED {data?.year ?? ""}</div>
          </div>
          {data ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div style={{ display: "flex", fontSize: 34, fontWeight: 900, color: "#0a0a0a" }}>@{data.profile.username} got xposed</div>
              <div style={{ display: "flex", gap: 22 }}>
                {tile(data.sample?.postsCapped ? "LATEST POSTS" : "POSTS", fmt(data.totals.posts))}
                {tile("HRS ON X", fmt(data.timeOnX.hours))}
              </div>
              <div style={{ display: "flex" }}>{tile("WORD OF THE YEAR", `“${(bestWords(data).word?.word ?? "vibes").slice(0, 14)}”`)}</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 40, fontWeight: 900, color: "#0a0a0a" }}>
              <div>{username ? `@${username}'s` : "ur"}</div>
              <div>year on X,</div>
              <div>remastered.</div>
            </div>
          )}
          <div style={{ display: "flex", background: "#0a0a0a", color: "#fff", fontSize: 28, fontWeight: 800, padding: "10px 20px", alignSelf: "flex-start" }}>get urs →</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font ? [{ name: "Unbounded", data: font, weight: 900, style: "normal" }] : undefined,
      // Finished cards rarely change: let the CDN keep them a day. Generic cards only 5 minutes.
      headers: { "Cache-Control": data ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" : "public, max-age=60, s-maxage=300" },
    },
  );
  return img;
}
