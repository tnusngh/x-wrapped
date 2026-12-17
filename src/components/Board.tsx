"use client";

// Design board: every screen of the app laid out side by side, for reviewing the design at a glance.
// Open /board (optionally /board?u=someone). Always uses demo data.

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Wrapped } from "@/lib/types";
import { Avatar, Label } from "./bits";
import Landing from "./Landing";
import Loading from "./Loading";
import { buildSlides } from "./Story";

const PHONE = { w: 390, h: 844 };
const DESK = { w: 1280, h: 800 };

function Frame({ w, h, scale, label, n, children }: { w: number; h: number; scale: number; label: string; n?: number; children: ReactNode }) {
  return (
    <figure className="flex flex-col items-center gap-3">
      <div className="overflow-hidden rounded-[22px] border-[3px] border-ink bg-white shadow-[6px_6px_0_#1d1414]" style={{ width: w * scale, height: h * scale }}>
        <div className="board-frame relative overflow-hidden" style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {children}
        </div>
      </div>
      <figcaption>
        <Label color="#fff" rotate={n !== undefined && n % 2 ? 2 : -2}>
          {n !== undefined ? `${String(n).padStart(2, "0")} · ` : ""}
          {label}
        </Label>
      </figcaption>
    </figure>
  );
}

export default function Board() {
  const [data, setData] = useState<Wrapped | null>(null);
  const [username, setUsername] = useState("");

  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get("u") || "enoughtanu";
    fetch(`/api/wrapped?username=${encodeURIComponent(u)}&demo=1`)
      .then((r) => r.json())
      .then((d: Wrapped) => {
        setUsername(u);
        setData(d);
      });
  }, []);

  const noop = () => {};
  const slides = data ? buildSlides(data, noop) : [];

  return (
    <main className="min-h-svh px-8 py-12" style={{ background: "radial-gradient(#3a2a2a 1px, transparent 1.5px) 0 0 / 22px 22px, #1d1414" }}>
      <header className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="sign text-6xl text-hotpink">X Wrapped</h1>
          <p className="font-hand mt-2 text-3xl text-cream">design board · every screen{username && ` · demo data for @${username}`}</p>
        </div>
        <Link href="/" className="rounded-xl border-2 border-ink bg-butter px-4 py-2 font-mono text-sm font-bold shadow-[3px_3px_0_#fff]">
          open the app →
        </Link>
      </header>

      <h2 className="font-display mb-6 text-3xl text-cream">desktop</h2>
      <div className="mb-16 flex flex-wrap items-start gap-10">
        <Frame w={DESK.w} h={DESK.h} scale={0.5} label="landing · wide">
          <Landing mode="demo" year={2026} onSubmit={noop} />
        </Frame>
        {data && slides[0] && (
          <Frame w={DESK.w} h={DESK.h} scale={0.5} label="story · wide (phone frame)">
            <div className="flex h-full items-center justify-center bg-ink">
              <div className={`${slides[0].bg} grain relative overflow-hidden rounded-[28px]`} style={{ width: 430, height: 752 }}>
                <StoryChrome data={data} idx={0} total={slides.length} />
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 overflow-hidden px-6 pt-20 pb-10">{slides[0].body}</div>
              </div>
            </div>
          </Frame>
        )}
      </div>

      <h2 className="font-display mb-6 text-3xl text-cream">mobile flow</h2>
      <div className="grid gap-x-8 gap-y-12" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${PHONE.w * 0.62}px, 1fr))` }}>
        <Frame w={PHONE.w} h={PHONE.h} scale={0.62} label="landing" n={1}>
          <Landing mode="demo" year={2026} onSubmit={noop} />
        </Frame>
        <Frame w={PHONE.w} h={PHONE.h} scale={0.62} label="loading" n={2}>
          <Loading username={username || "enoughtanu"} />
        </Frame>
        {data &&
          slides.map((s, i) => (
            <Frame key={s.key} w={PHONE.w} h={PHONE.h} scale={0.62} label={s.key} n={i + 3}>
              <div className={`${s.bg} grain relative h-full w-full overflow-hidden`}>
                <StoryChrome data={data} idx={i} total={slides.length} />
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 overflow-hidden px-6 pt-20 pb-10">{s.body}</div>
              </div>
            </Frame>
          ))}
        {!data && <p className="font-hand text-3xl text-cream">gluing the screens…</p>}
      </div>
    </main>
  );
}

/** Progress bars + profile header, frozen at a given page. */
function StoryChrome({ data, idx, total }: { data: Wrapped; idx: number; total: number }) {
  return (
    <>
      <div className="absolute inset-x-3 top-3 z-30 flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/70 ring-1 ring-ink/30">
            <div className="h-full bg-ink" style={{ width: i < idx ? "100%" : i === idx ? "55%" : 0 }} />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-3 top-7 z-30 flex items-center justify-between">
        <span className="flex max-w-[70%] items-center gap-2 rounded-full border-2 border-ink bg-white py-1 pr-3 pl-1 shadow-[2px_2px_0_#1d1414]">
          <Avatar person={data.profile} size={28} />
          <span className="truncate text-sm font-bold">@{data.profile.username}</span>
          <span className="text-xs">↗</span>
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded-full border-2 border-ink bg-butter px-2 py-0.5 font-mono text-[10px] font-bold">DEMO</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-white font-bold shadow-[2px_2px_0_#1d1414]">✕</span>
        </div>
      </div>
    </>
  );
}
