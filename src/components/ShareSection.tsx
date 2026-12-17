"use client";

import { useRef, useState, type CSSProperties } from "react";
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
    `My ${data.year} on X, wrapped.\n\n` +
    `${data.totals.posts.toLocaleString()} posts\n` +
    `${data.timeOnX.hours.toLocaleString()} hours on the timeline\n` +
    `Persona: ${data.persona.title}\n\n` +
    `See yours:`;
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
    <Section label="Share">
      <div className="flex flex-col items-center gap-10 sm:flex-row sm:items-center">
        <div className="shrink-0 overflow-hidden rounded-xl border border-line" style={{ width: W * PREVIEW, height: H * PREVIEW }}>
          <div ref={cardRef} style={{ width: W, height: H, transform: `scale(${PREVIEW})`, transformOrigin: "top left" }}>
            <Card data={data} host={typeof window !== "undefined" ? window.location.host : ""} />
          </div>
        </div>

        <div className="flex w-full flex-col gap-3">
          <h2 className="mb-3 text-4xl font-semibold tracking-tighter">
            Share your <span className="font-serif font-normal italic">year.</span>
          </h2>
          <a href={intent} target="_blank" rel="noreferrer" className="rounded-full bg-paper px-6 py-3.5 text-center text-sm font-semibold text-ink transition hover:opacity-90">
            Post on X
          </a>
          <button onClick={download} disabled={busy} className="rounded-full border border-line px-6 py-3.5 text-sm font-semibold transition hover:border-white/40 disabled:opacity-50">
            {busy ? "Preparing image…" : "Download image"}
          </button>
          {canNativeShare && (
            <button onClick={nativeShare} disabled={busy} className="rounded-full border border-line px-6 py-3.5 text-sm font-semibold transition hover:border-white/40">
              Share image
            </button>
          )}
          <button onClick={onReset} className="mt-4 text-left text-sm text-muted transition hover:text-paper">
            Try another username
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
    ["Likes", compact(data.totals.likesReceived)],
    ["Hours on X", `${data.timeOnX.hours.toLocaleString()}`],
    ["Peak hour", formatHour(data.peakHour)],
  ];
  const line = "1px solid #2a2a2a";
  const label: CSSProperties = { fontSize: 22, textTransform: "uppercase", letterSpacing: 5, color: "#8a8a8a" };
  return (
    <div
      style={{
        width: W,
        height: H,
        padding: "84px 88px",
        display: "flex",
        flexDirection: "column",
        background: "radial-gradient(circle at 50% 0%, #1c1c1c 0%, #000 60%)",
        color: "#f4f2ee",
        fontFamily: "var(--font-sans)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
        <span style={{ fontWeight: 600 }}>X Wrapped</span>
        <span style={{ color: "#8a8a8a" }}>{data.year}</span>
      </div>

      <div style={{ marginTop: 120, fontSize: 40, color: "#8a8a8a" }}>@{data.profile.username}</div>
      <div style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 120, lineHeight: 1, marginTop: 16, letterSpacing: -2 }}>
        {data.persona.title}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", marginTop: 90, borderTop: line }}>
        {stats.map(([k, v], i) => (
          <div key={k} style={{ padding: "34px 0", borderBottom: line, borderLeft: i % 2 ? line : "none", paddingLeft: i % 2 ? 40 : 0 }}>
            <div style={{ fontSize: 80, fontWeight: 600, letterSpacing: -3, lineHeight: 1 }}>{v}</div>
            <div style={{ ...label, marginTop: 14 }}>{k}</div>
          </div>
        ))}
      </div>

      {data.yourTop5.length > 0 && (
        <div style={{ marginTop: 56 }}>
          <div style={label}>Top people</div>
          <div style={{ fontSize: 30, marginTop: 16, lineHeight: 1.5 }}>{data.yourTop5.slice(0, 5).map((p) => "@" + p.username).join("   ")}</div>
        </div>
      )}

      <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", fontSize: 24, color: "#8a8a8a" }}>
        <span>{host || "X Wrapped"}</span>
        {data.mode === "demo" && <span style={{ letterSpacing: 4, textTransform: "uppercase" }}>Sample data</span>}
      </div>
    </div>
  );
}

function compact(n: number) {
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
