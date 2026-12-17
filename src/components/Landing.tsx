"use client";

import { useState } from "react";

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
      <div className="glow left-1/2 top-[30%] h-[90vh] w-[90vh] -translate-x-1/2 -translate-y-1/2" />

      <header className="relative z-10 flex items-center justify-between px-6 py-6 text-sm">
        <span className="font-semibold tracking-tight">X Wrapped</span>
        {mode === "demo" && <span className="text-xs uppercase tracking-widest text-muted">Demo</span>}
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
        <p className="mb-6 text-xs uppercase tracking-[0.35em] text-muted">{year} in review</p>
        <h1 className="text-6xl leading-[0.95] font-semibold tracking-tighter sm:text-8xl">
          Your year
          <br />
          <span className="font-serif font-normal italic">on X.</span>
        </h1>
        <p className="mt-6 max-w-sm text-base text-muted">Enter a username to see the posts, people and habits that defined the year.</p>

        <form
          className="mt-10 flex w-full max-w-md items-center gap-2 rounded-full border border-line bg-white/[0.03] p-1.5 transition focus-within:border-white/40"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(value);
          }}
        >
          <span className="pl-4 text-lg text-muted">@</span>
          <input
            aria-label="X username"
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="username"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-3 text-lg outline-none placeholder:text-white/25"
          />
          <button
            type="submit"
            disabled={!value.trim()}
            className="rounded-full bg-paper px-6 py-3 text-sm font-semibold text-ink transition hover:opacity-90 active:scale-95 disabled:opacity-30"
          >
            Continue
          </button>
        </form>
        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
        {mode === "demo" && <p className="mt-5 max-w-sm text-xs text-white/35">Demo mode: shows sample data, not real posts, until an X API key is connected.</p>}
      </div>
    </section>
  );
}
