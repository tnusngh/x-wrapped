"use client";

import { useState } from "react";
import { Label, Sticker, Tape } from "./bits";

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
    <section className="bg-checker-orange grain relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 py-16">
      {/* floating decorations */}
      <span className="floaty pointer-events-none absolute top-[6%] left-[6%] text-6xl sm:text-7xl" style={{ ["--r" as string]: "-12deg" }}>
        🎀
      </span>
      <span className="floaty pointer-events-none absolute right-[7%] bottom-[8%] text-6xl sm:text-7xl" style={{ animationDelay: "-1.5s", ["--r" as string]: "10deg" }}>
        🌸
      </span>
      <span className="floaty pointer-events-none absolute bottom-[14%] left-[8%] text-5xl" style={{ animationDelay: "-2.5s" }}>
        ⭐
      </span>
      <Sticker color="#ffd84d" rotate={14} size={92} className="absolute top-[3%] right-[5%] z-20 sm:right-[18%]">
        no
        <br />
        cap
      </Sticker>

      <div className="enter relative z-10 flex w-full max-w-md flex-col items-center">
        {/* the shop sign */}
        <div className="paper relative w-full rotate-[-2deg] px-6 pt-8 pb-6 text-center" style={{ ["--r" as string]: "-8deg", ["--r2" as string]: "-2deg" }}>
          <Tape style={{ top: -14, left: 20, transform: "rotate(-14deg)" }} />
          <Tape className="tape-pink" style={{ top: -14, right: 20, transform: "rotate(12deg)" }} />
          <p className="font-mono text-[11px] font-bold tracking-[0.3em] text-ink/60 uppercase">est. {year} · your timeline</p>
          <h1 className="sign mt-2 text-[64px] leading-[0.95] text-hotpink sm:text-[78px]">
            X<br />
            Wrapped
          </h1>
          <p className="font-hand mt-3 text-3xl text-ink">your year on X, but make it a scrapbook ✿</p>
        </div>

        {/* the order slip */}
        <form
          className="paper receipt-edge relative mt-8 w-[92%] rotate-[1.5deg] bg-cream px-5 pt-5 font-mono"
          style={{ ["--r" as string]: "6deg", ["--r2" as string]: "1.5deg" }}
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(value);
          }}
        >
          <p className="text-center text-xs font-bold tracking-[0.25em] uppercase">— order slip —</p>
          <label className="font-hand mt-3 block text-2xl leading-tight">drop ur profile link bestie 👇</label>
          <input
            aria-label="X profile link"
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="x.com/yourname"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="mt-2 w-full border-b-2 border-dashed border-ink/40 bg-transparent py-2 text-lg outline-none placeholder:text-ink/30 focus:border-hotpink"
          />
          <button
            type="submit"
            disabled={!value.trim()}
            className="mt-4 mb-2 w-full rounded-xl border-2 border-ink bg-cherry py-3 font-sans text-lg font-bold text-white shadow-[4px_4px_0_#1d1414] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1d1414] disabled:opacity-50"
          >
            wrap me ✦
          </button>
          {error && <p className="pb-2 text-center text-sm font-bold text-cherry">{error}</p>}
        </form>

        {mode === "demo" && (
          <div className="mt-7" style={{ ["--r" as string]: "-4deg" }}>
            <Label color="#ffc2df" rotate={-3}>
              demo mode · sample stats, not real posts (yet)
            </Label>
          </div>
        )}
      </div>
    </section>
  );
}
