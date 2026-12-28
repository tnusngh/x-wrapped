"use client";

// Acidgrafix building blocks: the artboard stage, avatars, the CD, the X-star, count-up numbers, post panels, people lists.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Person, PostSummary } from "@/lib/types";
import { texture, type TextureName } from "@/lib/textures";

export const ART_W = 250;
export const ART_H = 520;

/** A page background: a painted texture or a flat CSS class. */
export type Bg = { tex: TextureName } | { cls: string };

/**
 * A 250×520 artboard scaled to fill its parent. The background covers the whole parent (no letterbox bars);
 * the content keeps the exact proportions of the design board.
 */
export function Stage({ bg, children, className = "" }: { bg: Bg; children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [img, setImg] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = outer.current!;
    const fit = () => setScale(Math.min(el.clientWidth / ART_W, el.clientHeight / ART_H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const texName = "tex" in bg ? bg.tex : null;
  useEffect(() => {
    if (!texName) return;
    const id = requestAnimationFrame(() => setImg(texture(texName)));
    return () => cancelAnimationFrame(id);
  }, [texName]);

  const style: CSSProperties = texName ? { background: img ? `url(${img}) center/cover` : "#0a0a0a" } : {};
  return (
    <div ref={outer} className={`grain relative h-full w-full overflow-hidden ${"cls" in bg ? bg.cls : ""} ${className}`} style={style}>
      <div
        className="absolute top-1/2 left-1/2"
        style={{ width: ART_W, height: ART_H, transform: `translate(-50%, -50%) scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}

const PHOTO = "radial-gradient(circle at 50% 40%,#f6dccb 0 17%,transparent 18%),radial-gradient(ellipse 46% 30% at 50% 100%,#f6dccb 0 99%,transparent 100%),linear-gradient(160deg,#c9b8f5,#ff9ec9)";
const PICS = ["linear-gradient(135deg,#ffb3c7,#ff6a3d)", "linear-gradient(135deg,#a9f0ff,#4f5bd5)", "linear-gradient(135deg,#e8ffa3,#2ea86b)", "linear-gradient(135deg,#f5b3ff,#962fbf)", "linear-gradient(135deg,#ffd59a,#c2410c)"];

/** Profile picture; falls back to a soft gradient with the initial if there's no photo. */
export function Avatar({ person, size, i = 0, style }: { person: { username: string; avatar?: string }; size?: number; i?: number; style?: CSSProperties }) {
  const [broken, setBroken] = useState(false);
  const s: CSSProperties = { width: size, height: size, borderRadius: "50%", flex: "none", ...style };
  if (person.avatar && !broken)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={person.avatar} alt="" crossOrigin="anonymous" onError={() => setBroken(true)} style={{ ...s, objectFit: "cover" }} />;
  return (
    <span style={{ ...s, background: size && size < 20 ? PHOTO : PICS[i % PICS.length], color: "#fff", display: "grid", placeItems: "center", font: `900 ${(size ?? 26) * 0.42}px var(--font-display)` }}>
      {size && size >= 20 ? person.username[0]?.toUpperCase() : ""}
    </span>
  );
}

/** The holographic CD. With a person, their photo sits in the middle. */
export function Disc({ size, person, spin = "spin", style }: { size: number; person?: { username: string; avatar?: string }; spin?: "spin" | "spin-fast" | ""; style?: CSSProperties }) {
  // No photo (or it failed to load) → the plain shiny label, never an empty silhouette.
  const [failed, setFailed] = useState<string | null>(null);
  const photo = person?.avatar && failed !== person.avatar ? person.avatar : null;
  return (
    <div className={`disc ${spin}`} style={{ width: size, ...style }}>
      <div className={`label ${photo ? "" : "blank"}`} style={photo ? { background: PHOTO } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="" crossOrigin="anonymous" onError={() => setFailed(photo)} />}
      </div>
    </div>
  );
}

/** The X-star sticker: a four-point star turned into an X, stepped gradient yellow → violet → deep purple. */
export function XStar({ size, sparkles = true, from = "#ffe27a", mid = "#c86bff", to = "#3b0a8f", style }: { size: number; sparkles?: boolean; from?: string; mid?: string; to?: string; style?: CSSProperties }) {
  const d = "M50 3 C55 36 64 45 97 50 C64 55 55 64 50 97 C45 64 36 55 3 50 C36 45 45 36 50 3Z";
  const mix = (a: string, b: string, t: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join("");
  const steps = 11;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ overflow: "visible", flex: "none", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.35))", ...style }} aria-hidden>
      <g transform="rotate(45 50 50)">
        {Array.from({ length: steps }, (_, i) => {
          const t = i / (steps - 1), k = 1 - t * 0.86;
          return <path key={i} d={d} fill={t < 0.5 ? mix(from, mid, t * 2) : mix(mid, to, (t - 0.5) * 2)} transform={`translate(50 50) scale(${k.toFixed(3)}) translate(-50 -50)`} />;
        })}
      </g>
      {sparkles &&
        [[88, 14, 7], [12, 80, 6], [90, 78, 4.5], [14, 18, 3.5]].map(([x, y, r]) => (
          <path key={`${x}${y}`} d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill={from} />
        ))}
    </svg>
  );
}

/** Number that counts up when the page appears. */
export function CountUp({ value, duration = 1200 }: { value: number; duration?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  // Frozen picture mode (?slide=N): show the final number straight away.
  const still = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("slide");
  return <>{(still ? value : n).toLocaleString()}</>;
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en", { month: "short", day: "2-digit" });
export const short = (n: number) => (n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}K` : n.toLocaleString());
export const formatHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** A post as a black plastic panel with corner brackets. */
export function PostPanel({ post, meta, style, className = "brk" }: { post: PostSummary; meta?: string; style?: CSSProperties; className?: string }) {
  return (
    <div className={`post ${className}`} style={style}>
      <div className="m">@{post.authorUsername} · {fmtDate(post.createdAt)}{meta ? ` · ${meta}` : ""}</div>
      <p>{post.text.length > 180 ? post.text.slice(0, 177) + "…" : post.text}</p>
      <div className="k">
        <span>♥ {short(post.likes)}</span>
        <span>↻ {short(post.reposts)}</span>
        <span>💬 {short(post.replies)}</span>
      </div>
    </div>
  );
}

/** Five people as a tracklist: number, photo, name, @username + profile link, count. Each row opens their X profile. */
export function People({ people, unit }: { people: Person[]; unit: string }) {
  return (
    <div className="tl" data-no-nav>
      {people.map((p, i) => (
        <a key={p.username} href={`https://x.com/${p.username}`} target="_blank" rel="noreferrer">
          <span className="n">{String(i + 1).padStart(2, "0")}</span>
          <Avatar person={p} size={26} i={i} style={{ boxShadow: "0 0 0 1.5px var(--chrome)" }} />
          <span style={{ minWidth: 0 }}>
            <span className="nm" style={{ display: "block" }}>{p.name ?? p.username}</span>
            <small>@{p.username} · x.com/{p.username} ↗</small>
          </span>
          <span className="c">
            {p.count}
            <small>{unit}</small>
          </span>
        </a>
      ))}
    </div>
  );
}

export function Corners({ l, r, dark = false }: { l: string; r: string; dark?: boolean }) {
  const s: CSSProperties = { position: "absolute", bottom: 9, zIndex: 5, color: dark ? "#3a3d42" : undefined };
  return (
    <>
      <span className="lab" style={{ ...s, left: 10 }}>{l}</span>
      <span className="lab" style={{ ...s, right: 10 }}>{r}</span>
    </>
  );
}
