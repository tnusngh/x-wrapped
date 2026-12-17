"use client";

// Design board: every screen of the app side by side, drawn by the real components with demo data.
// Open /board (optionally /board?u=someone).

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Wrapped } from "@/lib/types";
import { fetchWrapped } from "@/lib/client";
import Landing from "./Landing";
import Loading from "./Loading";
import { buildSlides, StoryChrome } from "./Story";
import { ShareCard } from "./ShareSection";
import { Stage } from "./kit";

const PHONE = { w: 390, h: 812 };
const DESK = { w: 1280, h: 800 };

function Frame({ w, h, scale, label, n, children }: { w: number; h: number; scale: number; label: string; n?: number; children: ReactNode }) {
  return (
    <figure style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ width: w * scale, height: h * scale, overflow: "hidden", borderRadius: 18, boxShadow: "0 0 0 1.5px #3a3d42, 0 20px 40px -18px #000" }}>
        <div className="board-frame" style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "top left", position: "relative", overflow: "hidden" }}>
          {children}
        </div>
      </div>
      <figcaption className="mono" style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "#8b9097" }}>
        <b style={{ color: "#c9b8ff" }}>{n !== undefined ? String(n).padStart(2, "0") : "··"}</b> · {label}
      </figcaption>
    </figure>
  );
}

export default function Board() {
  const [data, setData] = useState<Wrapped | null>(null);
  const [username, setUsername] = useState("");

  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get("u") || "enoughtanu";
    fetchWrapped(u, { demo: true }).then((d) => {
      setUsername(u);
      setData(d);
    });
  }, []);

  const noop = () => {};
  const slides = data ? buildSlides(data, noop) : [];
  const S = 0.62;

  return (
    <main className="b-tech" style={{ minHeight: "100svh", padding: "48px 40px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 40 }}>
        <div>
          <h1 className="display chrome" style={{ fontSize: 56 }}>X Wrapped</h1>
          <p className="mono" style={{ color: "#8b9097", fontSize: 13, marginTop: 8 }}>design board · every screen, live from the app{username && ` · demo data for @${username}`}</p>
        </div>
        <Link href="/" className="btn" style={{ fontSize: 12 }}>open the app ▶</Link>
      </header>

      <div style={{ display: "grid", gap: "40px 28px", gridTemplateColumns: `repeat(auto-fill, minmax(${PHONE.w * S}px, 1fr))` }}>
        <Frame w={PHONE.w} h={PHONE.h} scale={S} label="welcome" n={1}>
          <Landing mode="demo" year={2026} onSubmit={noop} />
        </Frame>
        <Frame w={PHONE.w} h={PHONE.h} scale={S} label="loading" n={2}>
          <Loading username={username || "enoughtanu"} />
        </Frame>
        {data &&
          slides.map((s, i) => (
            <Frame key={s.key} w={PHONE.w} h={PHONE.h} scale={S} label={s.label} n={i + 3}>
              <Stage bg={s.bg}>
                <StoryChrome data={data} idx={i} total={slides.length} />
                <div className={`page ${s.dark ? "dk" : ""}`}>{s.body}</div>
              </Stage>
            </Frame>
          ))}
        {data && (
          <Frame w={PHONE.w} h={PHONE.h} scale={S} label="the image people post" n={slides.length + 3}>
            <div style={{ width: "100%", height: "100%", background: "#050505", display: "grid", placeItems: "center" }}>
              <div style={{ transform: `scale(${(PHONE.w - 30) / 250})` }}>
                <ShareCard data={data} host="xwrapped.app" />
              </div>
            </div>
          </Frame>
        )}
        {!data && <p className="mono" style={{ color: "#8b9097" }}>pressing the screens…</p>}
      </div>

      <h2 className="display chrome" style={{ fontSize: 28, margin: "56px 0 20px" }}>desktop</h2>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
        <Frame w={DESK.w} h={DESK.h} scale={0.5} label="welcome · laptop">
          <Landing mode="demo" year={2026} onSubmit={noop} />
        </Frame>
      </div>
    </main>
  );
}
