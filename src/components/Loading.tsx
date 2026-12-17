"use client";

import { useEffect, useState } from "react";

const LINES = ["stalking your timeline (respectfully)", "counting your ratios", "judging your 3am posts", "finding your besties", "cutting & gluing…"];

export default function Loading({ username }: { username: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, LINES.length - 1)), 480);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="bg-checker-pink grain relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <span className="spin-slow text-8xl">🌼</span>
      <div className="paper mt-8 rotate-[-2deg] px-6 py-4">
        <p className="font-mono text-xs font-bold tracking-[0.25em] text-ink/60 uppercase">@{username}</p>
        <p key={i} className="font-hand mt-1 text-3xl text-ink">
          {LINES[i]}…
        </p>
      </div>
    </section>
  );
}
