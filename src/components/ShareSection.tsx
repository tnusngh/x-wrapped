"use client";

// Last page: the chunky neon share image (story size, 1080×1920) + share buttons for X, Instagram and Facebook.

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { Wrapped } from "@/lib/types";
import { texture } from "@/lib/textures";
import { bestWords } from "@/lib/words";
import Coffee from "./Coffee";
import { Disc, short, XStar } from "./kit";

// The card is laid out at 250×444 (like the design board) and exported at 1080×1920.
const CW = 250;
const CH = 444;
const EXPORT = 1080 / CW;
const PREVIEW = 0.56;

export function ShareCard({ data, host }: { data: Wrapped; host: string }) {
  const word = bestWords(data).word?.word ?? "vibes";
  const tag = data.topHashtags[0]?.tag;
  return (
    <div style={{ width: CW, height: CH, position: "relative", overflow: "hidden", border: "3px solid var(--ink)", background: `url(${texture("neon2", 750, 1332)}) center/cover`, fontFamily: "var(--font-body)" }}>
      <div className="chunk display" style={{ position: "absolute", top: 14, left: 12, fontSize: 25, padding: "3px 8px", transform: "rotate(-5deg)", whiteSpace: "nowrap" }}>X WRAPPED</div>
      <div className="gothic" style={{ position: "absolute", top: 56, right: 14, background: "var(--ink)", color: "#fff", fontSize: 22, padding: "2px 8px", transform: "rotate(6deg)" }}>{data.year}</div>
      <div style={{ position: "absolute", top: 92, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative" }}>
          <Disc size={150} person={data.profile} spin="" />
          <XStar size={56} style={{ position: "absolute", left: -30, top: -14 }} />
          <div className="burst k" style={{ width: 74, position: "absolute", right: -34, bottom: -6, fontSize: 10, transform: "rotate(10deg)" }}>
            {short(data.timeOnX.hours)}<br />hrs on<br />X
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 254, left: 0, right: 0, textAlign: "center" }}>
        <span className="chunk mono" style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", transform: "rotate(-2deg)", display: "inline-block", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>@{data.profile.username}</span>
      </div>
      <div style={{ position: "absolute", top: 290, left: 12, right: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div className="tile" style={{ transform: "rotate(-2deg)" }}><small>{data.sample?.postsCapped ? "LATEST POSTS" : "POSTS"}</small><b>{data.totals.posts.toLocaleString()}</b></div>
        <div className="tile" style={{ transform: "rotate(2deg)" }}><small>LIKES</small><b>{short(data.totals.likesReceived)}</b></div>
        <div className="tile" style={{ transform: "rotate(1.5deg)" }}><small>WORD OF THE YEAR</small><b className="gothic" style={{ fontFamily: "var(--font-gothic)", fontWeight: 400, fontSize: word.length > 9 ? 15 : 19 }}>“{word}”</b></div>
        <div className="tile" style={{ transform: "rotate(-1.5deg)" }}>
          {data.yapperRank ? <><small>YAPPER RANK</small><b>top {data.yapperRank.topPercent}%</b></> : <><small>TOP HASHTAG</small><b style={{ fontSize: tag && tag.length > 9 ? Math.max(7, 112 / (tag.length + 1)) : tag ? 12 : 9, whiteSpace: "nowrap", overflowWrap: "normal" }}>{tag ? `#${tag}` : "none, humble"}</b></>}
        </div>
      </div>
      <div className="display" style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: "var(--ink)", color: "#fff", fontSize: 9, padding: "8px 10px", display: "flex", justifyContent: "space-between" }}>
        <span>get urs · {host || "xwrapped.app"}</span>
        <span>→</span>
      </div>
      {data.mode === "demo" && <div className="mono" style={{ position: "absolute", left: 12, bottom: 34, fontSize: 7, fontWeight: 700, color: "var(--ink)", background: "#fff", padding: "1px 4px" }}>DEMO DATA</div>}
    </div>
  );
}

export default function ShareSlide({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const host = typeof window !== "undefined" ? window.location.host : "";
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/u/${encodeURIComponent(data.profile.username)}` : "";
  const crew = (data.mutualTop5.length >= 2 ? data.mutualTop5 : data.yourTop5).slice(0, 3);
  const tweet =
    `my ${data.year} on X just got remastered and i'm being xposed 💀\n\n` +
    `${data.totals.posts.toLocaleString()} ${data.sample?.postsCapped ? "latest posts" : "posts"} · ${data.timeOnX.hours.toLocaleString()} hrs on the timeline\n` +
    `word of the year: “${bestWords(data).word?.word ?? "vibes"}”\n` +
    (crew.length ? `ride or dies: ${crew.map((p) => "@" + p.username).join(" ")} 🫶 ur turn\n` : "") +
    `\nget urs 👇`;
  const fileName = `x-wrapped-${data.profile.username}-${data.year}.png`;

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  async function makePng() {
    if (!cardRef.current) throw new Error("card missing");
    // No cacheBust: it adds ?123 to photo links, and X's photo server answers those with 404.
    return toPng(cardRef.current, { width: CW, height: CH, pixelRatio: EXPORT });
  }

  async function withBusy(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) flash("that didn't work 😭 try again, or screenshot it"); // AbortError = they closed the share sheet
    } finally {
      setBusy(false);
    }
  }

  const download = () =>
    withBusy(async () => {
      const a = document.createElement("a");
      a.href = await makePng();
      a.download = fileName;
      a.click();
    });

  // Instagram has no web share link: on phones we open the share sheet with the image (pick Instagram → Story);
  // on a computer we save the image instead.
  const shareInstagram = () =>
    withBusy(async () => {
      const blob = await (await fetch(await makePng())).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();
        flash("saved ✦ open insta → ur story → add this pic");
      }
    });

  const shareX = () => window.open(`https://x.com/intent/post?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`, "_blank", "noopener");
  const shareFacebook = () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank", "noopener");

  return (
    <div data-no-nav style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 9, width: "100%" }}>
      <div className="chunk display" style={{ fontSize: 17, padding: "3px 10px", transform: "rotate(-3deg)" }}>post it, bestie</div>
      <div style={{ width: CW * PREVIEW, height: CH * PREVIEW, transform: "rotate(2deg)", boxShadow: "4px 4px 0 var(--ink)" }}>
        <div style={{ transform: `scale(${PREVIEW})`, transformOrigin: "top left" }}>
          <div ref={cardRef}>
            <ShareCard data={data} host={host} />
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, width: "100%" }}>
        <button className="btn fat" style={{ background: "var(--ink)", color: "#fff" }} onClick={shareX} disabled={busy}>share on X</button>
        <button className="btn fat" style={{ background: "linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)", color: "#fff" }} onClick={shareInstagram} disabled={busy}>insta story</button>
        <button className="btn fat" style={{ background: "#1877f2", color: "#fff" }} onClick={shareFacebook} disabled={busy}>facebook</button>
        <button className="btn fat" style={{ background: "#fff" }} onClick={download} disabled={busy}>{busy ? "pressing…" : "save image"}</button>
      </div>
      {toast ? (
        <div className="chunk mono" style={{ fontSize: 9, padding: "3px 8px" }}>{toast}</div>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
          <button className="mono" onClick={onReset} style={{ fontSize: 9, color: "var(--ink)", background: "#fff", border: "2px solid var(--ink)", padding: "2px 8px", cursor: "pointer" }}>↺ wrap someone else</button>
          <Coffee className="mono" style={{ fontSize: 9, color: "var(--ink)", background: "#ffdd3c", border: "2px solid var(--ink)", padding: "2px 8px", textDecoration: "none" }} />
        </div>
      )}
    </div>
  );
}
