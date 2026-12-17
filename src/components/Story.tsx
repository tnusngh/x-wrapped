"use client";

// Spotify-Wrapped-style story player: tap right = next, tap left = back, hold = pause, arrow keys work too.
// Every slide is a scrapbook page.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Person, Wrapped } from "@/lib/types";
import { Avatar, CountUp, formatHour, Label, MONTHS, MONTHS_LONG, PaperPost, Polaroid, Sticker, Tape } from "./bits";
import ShareSlide from "./ShareSection";

const SLIDE_MS = 6500;

export type Slide = { key: string; bg: string; body: ReactNode; noAuto?: boolean };

function Title({ children, color = "text-white", className = "" }: { children: ReactNode; color?: string; className?: string }) {
  return <h2 className={`sign text-center text-[40px] leading-[1.02] ${color} ${className}`}>{children}</h2>;
}

function Hand({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`paper font-hand inline-block rotate-[-1.5deg] px-4 py-1.5 text-center text-2xl leading-tight ${className}`} style={{ ["--r2" as string]: "-1.5deg" }}>
      {children}
    </p>
  );
}

function hourVibe(h: number) {
  if (h < 5) return "certified 3am menace 🦉";
  if (h < 11) return "early bird, unhinged (complimentary) 🌅";
  if (h < 17) return "afternoon yapper, no thoughts just posts ☀️";
  if (h < 21) return "golden hour poster fr 🌇";
  return "night shift on the timeline 🌙";
}

function People({ people, empty }: { people: Person[]; empty: string }) {
  if (!people.length) return <Hand>{empty}</Hand>;
  const tapes = ["", "tape-pink", "tape-blue", "", "tape-pink"];
  return (
    <ol className="flex w-full flex-col gap-2.5">
      {people.map((p, i) => (
        <li
          key={p.username}
          className="paper relative flex items-center gap-3 px-3 py-2"
          style={{ transform: `rotate(${i % 2 ? 1.4 : -1.4}deg) translateX(${i % 2 ? 10 : -10}px)` }}
        >
          {i === 0 && <Tape className={tapes[i]} style={{ top: -12, left: -16, width: 70, transform: "rotate(-30deg)" }} />}
          <span className="font-display w-6 text-2xl text-hotpink">{i + 1}</span>
          <Avatar person={p} size={40} className="ring-2 ring-ink" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-bold">{p.name ?? p.username}</p>
            <p className="truncate font-mono text-xs text-ink/60">@{p.username}</p>
          </div>
          <span className="font-hand text-2xl text-cherry">{p.count}x</span>
        </li>
      ))}
    </ol>
  );
}

export function buildSlides(data: Wrapped, onReset: () => void): Slide[] {
  const { profile, totals, timeOnX, persona, media } = data;
  const [topWord, ...moreWords] = data.topWords;
  const maxMonth = Math.max(1, ...data.months);
  const strip = ["#ff5a1f", "#ff4fa3", "#2346d8", "#2f8f4e", "#ffd84d", "#e0262f"];
  const slides: Slide[] = [];

  slides.push({
    key: "intro",
    bg: "bg-checker-orange",
    body: (
      <>
        <Polaroid rotate={-5} caption={`@${profile.username}`} className="w-56">
          <Avatar person={profile} size={200} square />
        </Polaroid>
        <Title className="mt-2">
          ur {data.year}
          <br />
          on X, wrapped <span className="e">🎀</span>
        </Title>
        <Sticker color="#ffd84d" rotate={12} size={100} className="absolute top-[18%] right-5">
          bestie
          <br />
          buckle up
        </Sticker>
      </>
    ),
  });

  slides.push({
    key: "posts",
    bg: "bg-checker-pink",
    body: (
      <>
        <Title>u posted a LOT</Title>
        <div className="paper receipt-edge w-[88%] rotate-[2deg] px-5 pt-5 font-mono text-sm" style={{ ["--r2" as string]: "2deg" }}>
          <p className="text-center font-bold tracking-[0.2em]">X MART ✦ RECEIPT</p>
          <p className="text-center text-xs text-ink/60">JAN 01 — DEC 31, {data.year}</p>
          <div className="my-3 border-t-2 border-dashed border-ink/40" />
          {[
            ["ORIGINALS", totals.originals],
            ["REPLIES", totals.replies],
            ["REPOSTS (free)", totals.reposts],
          ].map(([k, v]) => (
            <p key={k} className="flex justify-between">
              <span>{k}</span>
              <span>{(v as number).toLocaleString()}</span>
            </p>
          ))}
          <div className="my-3 border-t-2 border-dashed border-ink/40" />
          <p className="flex items-end justify-between font-bold">
            <span>TOTAL POSTS</span>
            <span className="font-display text-3xl text-cherry">
              <CountUp value={totals.posts} />
            </span>
          </p>
          <p className="mt-1 flex justify-between text-xs">
            <span>PAID IN LIKES</span>
            <span>♥ {totals.likesReceived.toLocaleString()}</span>
          </p>
          <div className="mt-4 h-9" style={{ background: "repeating-linear-gradient(90deg,#1d1414 0 2px,transparent 2px 4px,#1d1414 4px 7px,transparent 7px 9px)" }} />
          <p className="mt-2 mb-1 text-center text-xs">thank u for yapping ♡</p>
        </div>
        <Hand>touch grass? never heard of her</Hand>
      </>
    ),
  });

  slides.push({
    key: "time",
    bg: "bg-dots",
    body: (
      <>
        <Label color="#fff">time spent on X</Label>
        <div className="paper relative w-[86%] rotate-[-2deg] px-6 py-6 text-center" style={{ ["--r2" as string]: "-2deg" }}>
          <Tape style={{ top: -14, left: 30, transform: "rotate(-10deg)" }} />
          <p className="font-display text-[88px] leading-none text-cherry">
            <CountUp value={timeOnX.hours} />
          </p>
          <p className="font-hand text-4xl">hours. on. X.</p>
        </div>
        <Sticker color="#ff4fa3" rotate={-8} size={120} className="text-white">
          that&apos;s
          <br />
          {timeOnX.days} days
          <br />
          💀
        </Sticker>
        <p className="font-hand max-w-[80%] rotate-[1deg] text-center text-xl text-ink/80">*vibes-based estimate. X doesn&apos;t spill ur screen time</p>
      </>
    ),
  });

  if (topWord)
    slides.push({
      key: "word",
      bg: "bg-lined",
      body: (
        <>
          <Label color="#ffd84d" rotate={-4}>
            word of the year
          </Label>
          <p className="font-display relative px-3 text-center text-[64px] leading-none text-ink">
            <span className="absolute inset-x-0 top-[45%] -z-0 h-[45%] -skew-x-6 bg-butter/80" />
            <span className="relative">“{topWord.word}”</span>
          </p>
          <Hand>
            u said it {topWord.count} times.
            <br />
            it&apos;s literally ur personality
          </Hand>
          <div className="mt-2 flex gap-3">
            {moreWords.slice(0, 3).map((w, i) => (
              <div
                key={w.word}
                className="flex h-24 w-24 flex-col items-center justify-center text-center shadow-[0_10px_16px_-8px_rgba(0,0,0,0.4)]"
                style={{ background: ["#ffd84d", "#ffc2df", "#bfe8c9"][i], transform: `rotate(${[-6, 4, -3][i]}deg)` }}
              >
                <span className="font-hand text-2xl leading-none">{w.word}</span>
                <span className="font-mono text-[10px] text-ink/60">{w.count}x</span>
              </div>
            ))}
          </div>
        </>
      ),
    });

  if (data.topPost)
    slides.push({
      key: "top",
      bg: "bg-grid",
      body: (
        <>
          <Title color="text-tangerine">the one that ATE <span className="e">🔥</span></Title>
          <Label color="#ffc2df">people loved this the most</Label>
          <div className="relative w-full">
            <PaperPost post={data.topPost} rotate={-2} />
            <Sticker color="#e0262f" rotate={14} size={86} className="absolute -right-2 -bottom-6 text-white">
              ♥ {data.topPost.likes.toLocaleString()}
            </Sticker>
          </div>
        </>
      ),
    });

  const shots = media.gallery.slice(0, 3);
  slides.push({
    key: "media",
    bg: "bg-checker-green",
    body: (
      <>
        <Title>camera roll era <span className="e">📸</span></Title>
        <div className="flex gap-3">
          <Sticker color="#ffd84d" rotate={-8} size={92}>
            {media.photos}
            <br />
            photos
          </Sticker>
          <Sticker color="#ff4fa3" rotate={6} size={92} className="text-white">
            {media.videos}
            <br />
            videos
          </Sticker>
          <Sticker color="#8ccfff" rotate={-4} size={92}>
            {media.gifs}
            <br />
            gifs
          </Sticker>
        </div>
        <div className="relative mt-1 h-52 w-full">
          {[0, 1, 2].map((i) => (
            <Polaroid
              key={i}
              rotate={[-9, 5, -2][i]}
              tape={["", "tape-pink", "tape-blue"][i]}
              caption={i === 0 && media.mostLoved ? `most loved ♥ ${media.mostLoved.likes.toLocaleString()}` : ["", "pov: u", "iconic"][i]}
              className="absolute w-36"
              style={{ left: ["2%", "56%", "30%"][i], top: [10, 0, 46][i], zIndex: i === 0 ? 3 : i }}
            >
              {shots[i] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={shots[i]} alt="" className="h-24 w-full object-cover" />
              ) : (
                <div className="flex h-24 items-center justify-center text-4xl" style={{ background: ["#ffc2df", "#ffd84d", "#cdb8f2"][i] }}>
                  {["📷", "🎥", "✨"][i]}
                </div>
              )}
            </Polaroid>
          ))}
        </div>
      </>
    ),
  });

  if (data.funniestReply)
    slides.push({
      key: "funny",
      bg: "bg-checker-red",
      body: (
        <>
          <Title>the reply that sent u <span className="e">😭</span></Title>
          <div className="w-full">
            <PaperPost post={data.funniestReply} rotate={2} tape="tape-pink" />
          </div>
          <Hand>we&apos;re still not ok</Hand>
        </>
      ),
    });

  if (data.collabPost)
    slides.push({
      key: "collab",
      bg: "bg-checker-blue",
      body: (
        <>
          <Title>group project era <span className="e">🤝</span></Title>
          <div className="w-full">
            <PaperPost post={data.collabPost} rotate={-1.5} tape="tape-blue" />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {(data.collabPost.people ?? []).slice(0, 4).map((p, i) => (
              <Label key={p} color={["#ffd84d", "#ffc2df", "#bfe8c9", "#fff"][i]} rotate={[-4, 3, -2, 5][i]}>
                @{p}
              </Label>
            ))}
          </div>
        </>
      ),
    });

  slides.push({
    key: "yours",
    bg: "bg-gingham",
    body: (
      <>
        <Title color="text-hotpink">ur ride or dies <span className="e">🫶</span></Title>
        <p className="font-hand -mt-2 text-2xl">the ones u could not stop replying to</p>
        <People people={data.yourTop5} empty="go make some moots bestie" />
      </>
    ),
  });

  slides.push({
    key: "theirs",
    bg: "bg-dots-lilac",
    body: (
      <>
        <Title>lowkey obsessed w/ u <span className="e">👀</span></Title>
        <p className="font-hand -mt-2 text-2xl">they live in ur replies fr</p>
        <People people={data.theirTop5} empty="ur fan club is loading…" />
      </>
    ),
  });

  slides.push({
    key: "rhythm",
    bg: "bg-stripes",
    body: (
      <>
        <Title color="text-cherry">
          {MONTHS_LONG[data.topMonth]} was ur
          <br />
          main character month
        </Title>
        <div className="paper relative w-full rotate-[1deg] px-4 pt-5 pb-3" style={{ ["--r2" as string]: "1deg" }}>
          <div className="flex h-36 items-end gap-1.5">
            {data.months.map((m, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full"
                    style={{
                      height: `${(m / maxMonth) * 100}%`,
                      minHeight: 4,
                      background: strip[i % strip.length],
                      opacity: i === data.topMonth ? 1 : 0.55,
                      outline: i === data.topMonth ? "2px solid #1d1414" : "none",
                    }}
                  />
                </div>
                <span className="font-mono text-[10px] font-bold">{MONTHS[i][0]}</span>
              </div>
            ))}
          </div>
        </div>
        <Sticker color="#ffd84d" rotate={-10} size={104}>
          peak hour
          <br />
          {formatHour(data.peakHour)}
        </Sticker>
        <Hand>{hourVibe(data.peakHour)}</Hand>
      </>
    ),
  });

  slides.push({
    key: "persona",
    bg: "bg-checker-orange",
    body: (
      <>
        <Label color="#fff" rotate={3}>
          the timeline has spoken
        </Label>
        <div className="sticker wiggle flex h-64 w-64 flex-col items-center justify-center rounded-full bg-hotpink p-6 text-center">
          <span className="text-7xl">{persona.emoji}</span>
          <span className="sign mt-2 text-[34px] leading-none text-white">{persona.title}</span>
        </div>
        <Hand>{persona.blurb}</Hand>
      </>
    ),
  });

  slides.push({ key: "share", bg: "bg-grid", noAuto: true, body: <ShareSlide data={data} onReset={onReset} /> });
  return slides;
}

export default function Story({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const [slides] = useState(() => buildSlides(data, onReset));
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const pressAt = useRef(0);
  const slide = slides[idx];

  const go = useCallback((d: number) => setIdx((i) => Math.max(0, Math.min(slides.length - 1, i + d))), [slides.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const interactive = (t: EventTarget) => (t as HTMLElement).closest?.("a,button,input,[data-no-nav]");

  return (
    <div className="flex min-h-svh items-center justify-center bg-ink sm:py-6">
      <div
        className={`${slide.bg} grain relative h-svh w-full overflow-hidden transition-[background] select-none sm:h-[min(880px,94svh)] sm:w-[430px] sm:rounded-[28px] sm:shadow-2xl`}
        onPointerDown={(e) => {
          if (interactive(e.target)) return;
          pressAt.current = Date.now();
          setPaused(true);
        }}
        onPointerUp={(e) => {
          if (interactive(e.target)) return;
          setPaused(false);
          if (Date.now() - pressAt.current > 350) return; // that was a hold, not a tap
          const r = e.currentTarget.getBoundingClientRect();
          go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
        }}
        onPointerLeave={() => setPaused(false)}
      >
        {/* progress bars */}
        <div className="absolute inset-x-3 top-3 z-30 flex gap-1">
          {slides.map((s, i) => (
            <div key={s.key} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/70 ring-1 ring-ink/30">
              {i < idx && <div className="h-full w-full bg-ink" />}
              {i === idx && (
                <div
                  key={`${s.key}-fill`}
                  className={`h-full bg-ink ${slide.noAuto ? "w-full" : "progress-fill"}`}
                  style={slide.noAuto ? undefined : { animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                  onAnimationEnd={() => go(1)}
                />
              )}
            </div>
          ))}
        </div>

        {/* header: profile link + close */}
        <div className="absolute inset-x-3 top-7 z-30 flex items-center justify-between">
          <a
            href={`https://x.com/${data.profile.username}`}
            target="_blank"
            rel="noreferrer"
            className="flex max-w-[70%] items-center gap-2 rounded-full border-2 border-ink bg-white py-1 pr-3 pl-1 shadow-[2px_2px_0_#1d1414]"
          >
            <Avatar person={data.profile} size={28} />
            <span className="truncate text-sm font-bold">@{data.profile.username}</span>
            <span className="text-xs">↗</span>
          </a>
          <div className="flex items-center gap-2">
            {data.mode === "demo" && <span className="rounded-full border-2 border-ink bg-butter px-2 py-0.5 font-mono text-[10px] font-bold">DEMO</span>}
            <button onClick={onReset} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-white font-bold shadow-[2px_2px_0_#1d1414]">
              ✕
            </button>
          </div>
        </div>

        {/* the page */}
        <div key={slide.key} className="enter absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 overflow-hidden px-6 pt-20 pb-10">
          {slide.body}
        </div>

        {idx === 0 && <p className="font-hand pointer-events-none absolute inset-x-0 bottom-4 z-20 text-center text-xl text-ink">tap to flip the page →</p>}
      </div>
    </div>
  );
}
