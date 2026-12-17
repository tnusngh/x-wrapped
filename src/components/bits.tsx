"use client";

// Small reusable pieces: reveal-on-scroll sections, count-up numbers, avatars, post cards.

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Person, PostSummary } from "@/lib/types";

export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

export function Section({ className = "", children, label }: { className?: string; children: ReactNode; label?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <section className={`snap-section relative flex flex-col justify-center overflow-hidden px-6 pt-20 pb-14 ${className}`}>
      <div ref={ref} data-in={inView} className="reveal mx-auto flex w-full max-w-2xl flex-col">
        {label && <p className="mb-6 text-xs uppercase tracking-[0.35em] text-muted">{label}</p>}
        {children}
      </div>
    </section>
  );
}

export function CountUp({ value, duration = 1400 }: { value: number; duration?: number }) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration]);
  return <span ref={ref}>{n.toLocaleString()}</span>;
}

export function Avatar({ person, size = 48 }: { person: { username: string; avatar?: string }; size?: number }) {
  if (person.avatar)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={person.avatar} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover grayscale" style={{ width: size, height: size }} />;
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full border border-line bg-white/[0.06] font-medium text-paper"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {person.username[0]?.toUpperCase()}
    </span>
  );
}

export function PostCard({ post }: { post: PostSummary }) {
  const date = new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return (
    <article className="rounded-2xl border border-line bg-white/[0.03] p-6 text-left">
      <div className="flex items-center gap-3">
        <Avatar person={{ username: post.authorUsername }} size={40} />
        <div className="leading-tight">
          <p className="font-medium">{post.authorName ?? post.authorUsername}</p>
          <p className="text-sm text-muted">
            @{post.authorUsername} · {date}
          </p>
        </div>
      </div>
      <p className="mt-4 text-xl leading-snug whitespace-pre-wrap break-words">{post.text}</p>
      <div className="mt-5 flex gap-6 text-sm text-muted">
        <span>{post.replies.toLocaleString()} replies</span>
        <span>{post.reposts.toLocaleString()} reposts</span>
        <span>{post.likes.toLocaleString()} likes</span>
      </div>
    </article>
  );
}

export function PeopleList({ people }: { people: Person[] }) {
  if (!people.length) return <p className="text-lg text-muted">Not enough conversations to rank yet.</p>;
  return (
    <ol className="flex flex-col divide-y divide-line border-y border-line">
      {people.map((p, i) => (
        <li key={p.username} className="flex items-center gap-4 py-3.5">
          <span className="w-6 font-serif text-2xl italic text-muted">{i + 1}</span>
          <Avatar person={p} size={40} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-medium">{p.name ?? p.username}</p>
            <p className="truncate text-sm text-muted">@{p.username}</p>
          </div>
          <span className="text-sm text-muted tabular-nums">{p.count}</span>
        </li>
      ))}
    </ol>
  );
}

export function formatHour(h: number) {
  const suffix = h < 12 ? "AM" : "PM";
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${suffix}`;
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
