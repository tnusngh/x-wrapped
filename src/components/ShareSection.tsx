"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { Wrapped } from "@/lib/types";
import { formatHour, Section } from "./bits";

const W = 1080;
const H = 1350;
const PREVIEW = 0.3; // the card is drawn at full size and shrunk for the on-page preview

export default function ShareSection({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/?u=${encodeURIComponent(data.profile.username)}` : "";
  const tweet =
    `My ${data.year} on X, wrapped 🎁\n\n` +
    `📝 ${data.totals.posts.toLocaleString()} posts\n` +
    `⏳ ~${data.timeOnX.hours.toLocaleString()} hours on the timeline\n` +
    `${data.persona.emoji} I'm "${data.persona.title}"\n\n` +
    `Get yours 👇`;
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`;

  async function makePng() {
    if (!cardRef.current) throw new Error("card missing");
    return toPng(cardRef.current, { width: W, height: H, pixelRatio: 1, cacheBust: true, style: { transform: "none" } });
  }

  async function download() {
    setBusy(true);
    try {
      const url = await makePng();
      const a = document.createElement("a");
      a.href = url;
      a.download = `x-wrapped-${data.profile.username}-${data.year}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  // On phones: open the native share sheet with the image attached (Instagram stories, WhatsApp…).
  async function nativeShare() {
    setBusy(true);
    try {
      const blob = await (await fetch(await makePng())).blob();
      const file = new File([blob], `x-wrapped-${data.profile.username}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: tweet, url: shareUrl });
      else await download();
    } catch {
      /* user closed the share sheet */
    } finally {
      setBusy(false);
    }
  }

  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <Section className="bg-ink" label="Share your wrapped">
      <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-start">
        <div className="shrink-0 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10" style={{ width: W * PREVIEW, height: H * PREVIEW }}>
          <div ref={cardRef} style={{ width: W, height: H, transform: `scale(${PREVIEW})`, transformOrigin: "top left" }}>
            <Card data={data} host={typeof window !== "undefined" ? window.location.host : ""} />
          </div>
        </div>

        <div className="flex w-full flex-col gap-3">
          <h2 className="mb-2 text-4xl font-bold tracking-tighter">
            Post it. <span className="font-serif font-normal italic text-lime">Flex a little.</span>
          </h2>
          <a href={intent} target="_blank" rel="noreferrer" className="rounded-full bg-white px-6 py-4 text-center font-semibold text-ink transition hover:scale-[1.02]">
            Share on 𝕏
          </a>
          <button onClick={download} disabled={busy} className="rounded-full bg-lime px-6 py-4 font-semibold text-ink transition hover:scale-[1.02] disabled:opacity-50">
            {busy ? "Making your card…" : "Download card ↓"}
          </button>
          {canNativeShare && (
            <button onClick={nativeShare} disabled={busy} className="rounded-full border border-white/25 px-6 py-4 font-semibold transition hover:bg-white/10">
              Share image…
            </button>
          )}
          <p className="text-sm text-white/50">Tip: download the card and attach it to your post — images get way more reach.</p>
          <button onClick={onReset} className="mt-4 text-left text-sm text-white/60 underline underline-offset-4 hover:text-white">
            Wrap someone else →
          </button>
        </div>
      </div>
    </Section>
  );
}

/** The 1080×1350 image people download and post. Inline sizes so it renders identically in the export. */
function Card({ data, host }: { data: Wrapped; host: string }) {
  const stats: [string, string][] = [
    ["Posts", data.totals.posts.toLocaleString()],
    ["Likes received", compact(data.totals.likesReceived)],
    ["Hours on X", `~${data.timeOnX.hours.toLocaleString()}`],
    ["Peak hour", formatHour(data.peakHour)],
  ];
  return (
    <div
      style={{
        width: W,
        height: H,
        padding: 80,
        display: "flex",
        flexDirection: "column",
        background: "radial-gradient(circle at 15% 10%, #7c5cff 0%, transparent 45%), radial-gradient(circle at 90% 85%, #ff5fa8 0%, transparent 45%), #0b0b10",
        color: "#f5f3ee",
        fontFamily: "var(--font-sans)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, opacity: 0.8 }}>
        <span style={{ fontWeight: 700 }}>𝕏 wrapped</span>
        <span>{data.year}</span>
      </div>

      <div style={{ marginTop: 50, fontSize: 44, opacity: 0.75 }}>@{data.profile.username}</div>
      <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -4, lineHeight: 1, marginTop: 10 }}>
        {data.persona.emoji} {data.persona.title}
      </div>
      <div style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 42, marginTop: 20, opacity: 0.85, maxWidth: 860 }}>
        {data.persona.blurb}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 50 }}>
        {stats.map(([k, v], i) => (
          <div key={k} style={{ background: i === 0 ? "#d4ff3f" : "rgba(255,255,255,0.08)", color: i === 0 ? "#0b0b10" : "inherit", borderRadius: 36, padding: "28px 36px" }}>
            <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{v}</div>
            <div style={{ fontSize: 26, textTransform: "uppercase", letterSpacing: 4, opacity: 0.7, marginTop: 10 }}>{k}</div>
          </div>
        ))}
      </div>

      {data.yourTop5.length > 0 && (
        <div style={{ marginTop: 44 }}>
          <div style={{ fontSize: 26, textTransform: "uppercase", letterSpacing: 4, opacity: 0.6 }}>My top humans</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 16 }}>
            {data.yourTop5.slice(0, 5).map((p) => (
              <span key={p.username} style={{ fontSize: 27, fontWeight: 600, padding: "8px 20px", borderRadius: 999, background: "rgba(255,255,255,0.12)" }}>
                @{p.username}
              </span>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: "auto", paddingTop: 28, display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 28, opacity: 0.75 }}>
        <span>Get yours → {host || "X Wrapped"}</span>
        {data.mode === "demo" && <span style={{ fontSize: 22, letterSpacing: 3, textTransform: "uppercase" }}>demo data</span>}
      </div>
    </div>
  );
}

function compact(n: number) {
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
