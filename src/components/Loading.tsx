"use client";

import { useEffect, useState } from "react";

const LINES = ["Reading your posts", "Counting replies", "Finding your people", "Putting it together"];

export default function Loading({ username }: { username: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, LINES.length - 1)), 600);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div className="glow h-[70vh] w-[70vh]" />
      <p className="relative text-xs uppercase tracking-[0.35em] text-muted">@{username}</p>
      <p key={i} className="relative mt-4 font-serif text-4xl italic sm:text-5xl">
        {LINES[i]}…
      </p>
      <div className="relative mt-10 h-px w-48 overflow-hidden bg-line">
        <div className="h-full bg-paper transition-all duration-500" style={{ width: `${((i + 1) / LINES.length) * 100}%` }} />
      </div>
    </section>
  );
}
