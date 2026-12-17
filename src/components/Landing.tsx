"use client";

import { useState } from "react";

const TEASERS = ["Total posts", "Your top post", "Funniest reply", "Time on X", "Your 5 humans", "Who loves you most", "Your persona", "Peak hour"];

export default function Landing({
  mode,
  year,
  onSubmit,
  error,
}: {
  mode: "demo" | "x";
  year: number;
  onSubmit: (username: string) => void;
  error?: string;
}) {
  const [value, setValue] = useState("");

  return (
    <section className="relative flex min-h-svh flex-col overflow-hidden">
      <div className="blob left-[-10vw] top-[-10vh] h-[55vh] w-[55vh] bg-violet" />
      <div className="blob right-[-15vw] top-[20vh] h-[50vh] w-[50vh] bg-pink" style={{ animationDelay: "-6s" }} />
      <div className="blob bottom-[-20vh] left-[20vw] h-[50vh] w-[50vh] bg-lime opacity-30" style={{ animationDelay: "-11s" }} />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 text-sm">
        <span className="font-semibold tracking-tight">
          𝕏 <span className="opacity-70">wrapped</span>
        </span>
        {mode === "demo" && (
          <span className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs uppercase tracking-widest text-white/70">
            Demo mode
          </span>
        )}
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 pb-16">
        <p className="mb-5 text-sm uppercase tracking-[0.3em] text-lime">Your {year}, wrapped</p>
        <h1 className="text-[15vw] leading-[0.88] font-bold tracking-tighter sm:text-8xl">
          You posted.
          <br />
          <span className="font-serif font-normal italic text-pink">We counted.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-white/70">
          Drop your X handle. Get your top post, funniest reply, your favorite humans, and the persona the timeline secretly thinks you are.
        </p>

        <form
          className="mt-10 flex w-full max-w-lg items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] p-2 backdrop-blur-md focus-within:border-lime/70"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(value);
          }}
        >
          <span className="pl-4 text-xl text-white/40">@</span>
          <input
            aria-label="X username"
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="yourhandle"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-3 text-xl outline-none placeholder:text-white/30"
          />
          <button
            type="submit"
            disabled={!value.trim()}
            className="rounded-full bg-lime px-6 py-3 font-semibold text-ink transition hover:scale-[1.03] active:scale-95 disabled:opacity-40"
          >
            Wrap it →
          </button>
        </form>
        {error && <p className="mt-4 text-pink">{error}</p>}
        {mode === "demo" && (
          <p className="mt-4 max-w-lg text-xs text-white/45">
            Demo mode: no X API key is connected yet, so stats are generated sample data — not your real posts.
          </p>
        )}
      </div>

      <div className="relative z-10 overflow-hidden border-t border-white/10 py-4">
        <div className="marquee flex w-max gap-10 whitespace-nowrap text-sm uppercase tracking-[0.25em] text-white/50">
          {[...TEASERS, ...TEASERS].map((t, i) => (
            <span key={i}>
              {t} <span className="text-lime">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
