"use client";

import { useEffect, useState } from "react";

const LINES = ["Scrolling your timeline…", "Counting your ratios…", "Reading the replies (sorry)…", "Finding your people…", "Picking your persona…"];

export default function Loading({ username }: { username: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % LINES.length), 650);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div className="blob h-[60vh] w-[60vh] bg-violet" />
      <div className="relative z-10">
        <div className="mx-auto mb-8 h-20 w-20 animate-spin rounded-full border-4 border-white/10 border-t-lime" />
        <p className="text-sm uppercase tracking-[0.3em] text-white/50">@{username}</p>
        <p key={i} className="mt-3 animate-pulse font-serif text-4xl italic sm:text-5xl">
          {LINES[i]}
        </p>
      </div>
    </section>
  );
}
