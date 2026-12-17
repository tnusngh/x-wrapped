"use client";

// Scrapbook building blocks: avatars, count-up numbers, tape, stickers, polaroids, paper posts.

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { PostSummary } from "@/lib/types";

/** Profile picture with a cute fallback (initial on a colored circle) if the image can't load. */
export function Avatar({ person, size = 48, className = "", square = false }: { person: { username: string; avatar?: string }; size?: number; className?: string; square?: boolean }) {
  const shape = square ? "" : "rounded-full";
  const [broken, setBroken] = useState(false);
  const colors = ["#ff5a1f", "#ff4fa3", "#2346d8", "#2f8f4e", "#ffd84d", "#e0262f"];
  const color = colors[[...person.username].reduce((s, c) => s + c.charCodeAt(0), 0) % colors.length];
  if (person.avatar && !broken)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.avatar}
        alt=""
        crossOrigin="anonymous"
        onError={() => setBroken(true)}
        className={`shrink-0 object-cover ${shape} ${className}`}
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      className={`font-display flex shrink-0 items-center justify-center text-white ${shape} ${className}`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.45 }}
    >
      {person.username[0]?.toUpperCase()}
    </span>
  );
}

/** Number that counts up from 0 when the slide appears. */
export function CountUp({ value, duration = 1300 }: { value: number; duration?: number }) {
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
  return <>{n.toLocaleString()}</>;
}

export function Tape({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={`tape ${className}`} style={style} />;
}

/** Round, rotated sticker with a white outline. */
export function Sticker({ children, color = "#ffd84d", rotate = -10, size = 96, className = "", style }: { children: ReactNode; color?: string; rotate?: number; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={`sticker font-display flex items-center justify-center rounded-full text-center leading-[1.05] ${className}`}
      style={{ width: size, height: size, background: color, transform: `rotate(${rotate}deg)`, fontSize: size * 0.17, ...style }}
    >
      {children}
    </span>
  );
}

/** Pill-shaped label, like the little price tags in a shop window. */
export function Label({ children, color = "#fff", rotate = -3, className = "" }: { children: ReactNode; color?: string; rotate?: number; className?: string }) {
  return (
    <span
      className={`inline-block rounded-md border-2 border-ink px-3 py-1 font-mono text-[11px] font-bold tracking-widest uppercase ${className}`}
      style={{ background: color, transform: `rotate(${rotate}deg)`, boxShadow: "3px 3px 0 #1d1414" }}
    >
      {children}
    </span>
  );
}

export function Polaroid({ children, caption, rotate = -4, tape = "", className = "", style }: { children: ReactNode; caption?: ReactNode; rotate?: number; tape?: string; className?: string; style?: CSSProperties }) {
  return (
    <figure className={`paper p-3 pb-2 ${className.includes("absolute") ? "" : "relative"} ${className}`} style={{ transform: `rotate(${rotate}deg)`, ...style }}>
      <Tape className={tape} style={{ top: -14, left: "50%", marginLeft: -55, transform: "rotate(-4deg)" }} />
      <div className="overflow-hidden bg-ink/5">{children}</div>
      {caption && <figcaption className="font-hand pt-1.5 text-center text-2xl leading-tight text-ink">{caption}</figcaption>}
    </figure>
  );
}

/** A post, printed out and stuck onto the page. */
export function PaperPost({ post, rotate = -2, tape = "" }: { post: PostSummary; rotate?: number; tape?: string }) {
  const date = new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const img = post.media?.find((m) => m.url)?.url;
  return (
    <article className="paper torn-bottom relative p-5 pb-9 text-left" style={{ transform: `rotate(${rotate}deg)` }}>
      <Tape className={tape} style={{ top: -12, right: 24, transform: "rotate(8deg)" }} />
      <div className="flex items-center gap-2.5">
        <Avatar person={{ username: post.authorUsername }} size={34} />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold">{post.authorName ?? post.authorUsername}</p>
          <p className="truncate text-xs text-ink/50">
            @{post.authorUsername} · {date}
          </p>
        </div>
      </div>
      <p className="mt-3 text-[17px] leading-snug break-words whitespace-pre-wrap">{post.text}</p>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className="mt-3 max-h-44 w-full rounded-lg object-cover" />
      )}
      <div className="mt-3 flex gap-4 font-mono text-xs text-ink/60">
        <span>♥ {post.likes.toLocaleString()}</span>
        <span>↻ {post.reposts.toLocaleString()}</span>
        <span>💬 {post.replies.toLocaleString()}</span>
      </div>
    </article>
  );
}

export function formatHour(h: number) {
  const suffix = h < 12 ? "AM" : "PM";
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${suffix}`;
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
