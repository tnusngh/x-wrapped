"use client";

// Last story page: the downloadable scrapbook card (1080×1920, story-sized) + share buttons for X, Instagram and Facebook.

import { useRef, useState, type CSSProperties } from "react";
import { toPng } from "html-to-image";
import type { Wrapped } from "@/lib/types";
import { Avatar, formatHour } from "./bits";

const W = 1080;
const H = 1920;
const PREVIEW = 0.2;

export default function ShareSlide({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/?u=${encodeURIComponent(data.profile.username)}` : "";
  const tweet =
    `my ${data.year} on X got wrapped and i'm being exposed 💀\n\n` +
    `${data.totals.posts.toLocaleString()} posts, ${data.timeOnX.hours.toLocaleString()} hrs on the timeline\n` +
    `persona: ${data.persona.title} ${data.persona.emoji}\n\n` +
    `get urs 👇`;
  const fileName = `x-wrapped-${data.profile.username}-${data.year}.png`;

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  async function makePng() {
    if (!cardRef.current) throw new Error("card missing");
    return toPng(cardRef.current, { width: W, height: H, pixelRatio: 1, cacheBust: true, style: { transform: "none" } });
  }

  async function download() {
    const url = await makePng();
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
  }

  async function withBusy(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch {
      /* closed the share sheet, or the image failed */
    } finally {
      setBusy(false);
    }
  }

  // Instagram has no web share link. On phones we open the share sheet with the image
  // (pick Instagram → Story). On desktop we download the image so it can be posted from the app.
  const shareInstagram = () =>
    withBusy(async () => {
      const blob = await (await fetch(await makePng())).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        await download();
        flash("saved ✦ open Instagram → ur story → add this pic");
      }
    });

  const shareX = () => window.open(`https://x.com/intent/post?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`, "_blank", "noopener");
  const shareFacebook = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank", "noopener");

  const btn = "rounded-xl border-2 border-ink py-2.5 text-sm font-bold shadow-[3px_3px_0_#1d1414] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#1d1414] disabled:opacity-50";

  return (
    <>
      <h2 className="sign text-center text-[34px] leading-none text-hotpink">post it, bestie</h2>
      <div className="relative rotate-[-2deg] overflow-hidden rounded-lg border-2 border-ink shadow-[5px_5px_0_#1d1414]" style={{ width: W * PREVIEW, height: H * PREVIEW }}>
        <div ref={cardRef} style={{ width: W, height: H, transform: `scale(${PREVIEW})`, transformOrigin: "top left" }}>
          <Card data={data} host={typeof window !== "undefined" ? window.location.host : ""} />
        </div>
      </div>
      <div className="grid w-full grid-cols-2 gap-2.5">
        <button onClick={shareX} className={`${btn} bg-ink text-white`}>
          share on X
        </button>
        <button onClick={shareInstagram} disabled={busy} className={`${btn} text-white`} style={{ background: "linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)" }}>
          insta story
        </button>
        <button onClick={shareFacebook} className={`${btn} bg-[#1877f2] text-white`}>
          facebook
        </button>
        <button onClick={() => withBusy(download)} disabled={busy} className={`${btn} bg-butter`}>
          {busy ? "gluing…" : "save image"}
        </button>
      </div>
      <button onClick={onReset} className="font-hand text-2xl text-ink underline decoration-wavy decoration-hotpink underline-offset-4">
        wrap someone else →
      </button>
      {toast && (
        <p data-no-nav className="paper absolute inset-x-6 bottom-6 z-40 rotate-[-1deg] px-4 py-3 text-center font-mono text-xs font-bold">
          {toast}
        </p>
      )}
    </>
  );
}

/** The 1080×1920 scrapbook image people post to their story. */
function Card({ data, host }: { data: Wrapped; host: string }) {
  const paper: CSSProperties = { background: "#fffdf7", boxShadow: "0 30px 50px -20px rgba(60,20,10,.55)", position: "relative" };
  const tape = (s: CSSProperties): CSSProperties => ({ position: "absolute", width: 200, height: 54, background: "rgba(255,216,77,.8)", ...s });
  const rows: [string, string][] = [
    ["POSTS", data.totals.posts.toLocaleString()],
    ["LIKES", data.totals.likesReceived.toLocaleString()],
    ["HOURS ON X", data.timeOnX.hours.toLocaleString()],
    ["PHOTOS + VIDEOS", (data.media.photos + data.media.videos).toLocaleString()],
    ["PEAK HOUR", formatHour(data.peakHour)],
    ["WORD OF THE YEAR", data.topWords[0] ? `"${data.topWords[0].word}"` : "—"],
  ];

  return (
    <div className="bg-checker-orange" style={{ width: W, height: H, position: "relative", overflow: "hidden", fontFamily: "var(--font-sans)", color: "#1d1414", backgroundSize: "120px 120px" }}>
      {/* sign */}
      <div style={{ ...paper, position: "absolute", top: 90, left: 90, right: 90, padding: "50px 40px 36px", textAlign: "center", transform: "rotate(-2deg)" }}>
        <span style={tape({ top: -26, left: 40, transform: "rotate(-12deg)" })} />
        <span style={tape({ top: -26, right: 40, transform: "rotate(10deg)", background: "rgba(255,79,163,.75)" })} />
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 26, letterSpacing: 8, opacity: 0.6, fontWeight: 700 }}>MY {data.year} ON X</div>
        <div className="sign" style={{ fontSize: 150, lineHeight: 0.95, color: "#ff4fa3", marginTop: 10, WebkitTextStroke: "4px #1d1414", textShadow: "8px 8px 0 #1d1414" }}>
          X Wrapped
        </div>
      </div>

      {/* polaroid */}
      <div style={{ ...paper, position: "absolute", top: 470, left: 110, width: 400, padding: "22px 22px 12px", transform: "rotate(-6deg)" }}>
        <span style={tape({ top: -24, left: 100, transform: "rotate(-4deg)", background: "rgba(140,207,255,.85)" })} />
        <Avatar person={data.profile} size={356} square />
        <div style={{ fontFamily: "var(--font-hand)", fontSize: 50, textAlign: "center", marginTop: 6 }}>@{data.profile.username}</div>
      </div>

      {/* persona sticker */}
      <div
        style={{
          position: "absolute",
          top: 500,
          right: 90,
          width: 440,
          height: 440,
          borderRadius: "50%",
          background: "#ff4fa3",
          boxShadow: "0 0 0 14px #fff, 0 30px 40px -14px rgba(0,0,0,.5)",
          transform: "rotate(8deg)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: 40,
        }}
      >
        <div style={{ fontSize: 130, lineHeight: 1 }}>{data.persona.emoji}</div>
        <div className="sign" style={{ fontSize: 64, lineHeight: 1, color: "#fff", marginTop: 14, WebkitTextStroke: "2.5px #1d1414", textShadow: "4px 4px 0 #1d1414" }}>
          {data.persona.title}
        </div>
      </div>

      {/* receipt */}
      <div style={{ ...paper, position: "absolute", top: 1060, left: 150, right: 150, padding: "44px 50px 50px", fontFamily: "var(--font-mono)", fontSize: 34, transform: "rotate(2deg)" }}>
        <div style={{ textAlign: "center", fontWeight: 700, letterSpacing: 6 }}>X MART ✦ RECEIPT</div>
        <div style={{ borderTop: "4px dashed rgba(29,20,20,.4)", margin: "26px 0" }} />
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
            <span>{k}</span>
            <span style={{ fontWeight: 700 }}>{v}</span>
          </div>
        ))}
        <div style={{ borderTop: "4px dashed rgba(29,20,20,.4)", margin: "26px 0 18px" }} />
        <div style={{ textAlign: "center", fontFamily: "var(--font-hand)", fontSize: 50 }}>thank u for yapping ♡</div>
      </div>

      {/* footer tag */}
      <div
        style={{
          position: "absolute",
          bottom: 90,
          left: "50%",
          transform: "translateX(-50%) rotate(-3deg)",
          background: "#ffd84d",
          border: "5px solid #1d1414",
          borderRadius: 18,
          boxShadow: "8px 8px 0 #1d1414",
          padding: "18px 36px",
          fontFamily: "var(--font-mono)",
          fontWeight: 700,
          fontSize: 34,
          whiteSpace: "nowrap",
        }}
      >
        get urs → {host || "X Wrapped"}
        {data.mode === "demo" ? " · demo" : ""}
      </div>
      <div style={{ position: "absolute", top: 1010, left: 70, fontSize: 110, transform: "rotate(-18deg)" }}>🎀</div>
      <div style={{ position: "absolute", bottom: 230, right: 60, fontSize: 100, transform: "rotate(12deg)" }}>🌸</div>
    </div>
  );
}
