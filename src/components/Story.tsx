"use client";

// The story player: tap right = next, tap left = back, hold = pause, arrow keys too.
// Every page is drawn on the 250×520 artboard from the design board and scaled to the screen.

import { bestWords } from "@/lib/words";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Wrapped } from "@/lib/types";
import { warm, type TextureName } from "@/lib/textures";
import { Avatar, Corners, CountUp, Disc, formatHour, MONTHS, MONTHS_LONG, People, PostPanel, short, Stage, XStar, type Bg } from "./kit";
import ShareSlide from "./ShareSection";

const SLIDE_MS = 6500;

export type Slide = { key: string; label: string; bg: Bg; dark?: boolean; body: ReactNode; noAuto?: boolean };

function hourVibe(h: number) {
  if (h < 5) return "certified 3am menace 🦉";
  if (h < 11) return "posting before coffee. unhinged 🌅";
  if (h < 17) return "posting on company time 👀";
  if (h < 21) return "golden hour poster fr 🌇";
  return "night shift on the timeline 🌙";
}

/** Busiest hour on the viewer's own clock. We store posts per UTC hour; half-hour zones like India split evenly between two hours. */
function localPeak(data: Wrapped) {
  const shift = -new Date().getTimezoneOffset() / 60;
  const lo = Math.floor(shift), part = shift - lo;
  const local = Array(24).fill(0) as number[];
  data.hours.forEach((n, h) => {
    local[(((h + lo) % 24) + 24) % 24] += n * (1 - part);
    local[(((h + lo + 1) % 24) + 24) % 24] += n * part;
  });
  return local.indexOf(Math.max(...local));
}

const tag = (n: number, text: string, mark?: string) => (
  <div className="tag">
    <b>{mark ?? `TRK ${String(n).padStart(2, "0")}`}</b>
    {text}
  </div>
);

export function buildSlides(data: Wrapped, onReset: () => void): Slide[] {
  const { totals, timeOnX, profile } = data;
  const s: Slide[] = [];
  const peakHour = localPeak(data);
  let trk = 0;
  const T = () => ++trk;

  // 01 intro
  s.push({
    key: "intro",
    label: "intro",
    bg: { tex: "purple" },
    body: (
      <>
        <Disc size={170} person={profile} />
        {tag(T(), `@${profile.username}`)}
        <div className="display lift" style={{ fontSize: 28 }}>ur {data.year} on X,</div>
        <div className="gothic lift" style={{ fontSize: 36, marginTop: -10 }}>remastered</div>
        <div className="mono lift" style={{ fontSize: 9, opacity: 0.85 }}>we read ur posts so ur therapist doesn&apos;t have to</div>
      </>
    ),
  });

  // 02 total posts
  const capped = data.sample?.postsCapped; // we only read their latest posts
  const lots = capped || totals.posts > 500, few = !capped && totals.posts < 100;
  s.push({
    key: "posts",
    label: "total posts",
    bg: { tex: "soft" },
    dark: true,
    body: (
      <>
        <div className="display" style={{ fontSize: 24, color: "var(--ink)" }}>{lots ? "u posted a LOT" : few ? "lurker behavior detected" : "u kept it chill-ish"}</div>
        <div className="spec brk" style={{ border: "1.5px solid var(--ink)" }}>
          <div className="r" style={{ fontWeight: 700 }}><span>SPEC SHEET</span><span>XW/{T().toString().padStart(2, "0")}</span></div>
          <hr />
          <div className="r"><span>ORIGINALS</span><span>{totals.originals.toLocaleString()}</span></div>
          <div className="r"><span>REPLIES</span><span>{totals.replies.toLocaleString()}</span></div>
          <div className="r"><span>REPOSTS (free real estate)</span><span>{totals.reposts.toLocaleString()}</span></div>
          <hr />
          <div className="r" style={{ alignItems: "center" }}>
            <span style={{ fontWeight: 700 }}>{capped ? "LATEST POSTS" : "TOTAL POSTS"}</span>
            <span className="display" style={{ fontSize: 20, background: "var(--ink)", color: "var(--acid)", padding: "2px 6px" }}><CountUp value={totals.posts} /></span>
          </div>
          <div className="r"><span>PAID IN LIKES</span><span>♥ {totals.likesReceived.toLocaleString()}</span></div>
          <div className="barcode" style={{ marginTop: 8 }} />
          <div style={{ textAlign: "center", fontSize: 8, marginTop: 3 }}>thank u for yapping. no refunds</div>
        </div>
        <div className="mono" style={{ fontSize: 10, color: "var(--ink)" }}>{lots ? "touch grass? never heard of her" : few ? "mysterious. we respect it" : "balanced, as all things should be"}</div>
        {data.yapperRank && (
          <div className="burst m" style={{ width: 82, position: "absolute", right: 6, top: 52, fontSize: 9, transform: "rotate(10deg)" }}>
            top<br />{data.yapperRank.topPercent}%<br />yapper
          </div>
        )}
      </>
    ),
  });

  // 03 time on X
  const days = timeOnX.days;
  s.push({
    key: "time",
    label: "time on X",
    bg: { tex: "dark" },
    body: (
      <>
        {tag(T(), capped ? `ur last ${totals.posts} posts took` : "time spent on X")}
        <div className="display" style={{ fontSize: timeOnX.hours > 999 ? 70 : 92, color: "#fff", letterSpacing: "-.05em", textShadow: "0 4px 24px rgba(0,0,0,.55)" }}><CountUp value={timeOnX.hours} /></div>
        <div className="display" style={{ fontSize: 16, color: "#fff", marginTop: -8, textShadow: "0 2px 10px rgba(0,0,0,.6)" }}>hours. on. X.</div>
        <div className="burst h" style={{ width: 110, fontSize: 12 }}>
          {days >= 1 ? <>that&apos;s<br />{Math.round(days)} {Math.round(days) === 1 ? "day" : "days"}<br />💀</> : <>basically<br />offline<br />😇</>}
        </div>
        <div className="mono" style={{ fontSize: 8.5, color: "#f1e9ee", textShadow: "0 1px 6px rgba(0,0,0,.7)" }}>*vibes-based estimate. X won&apos;t spill ur real screen time</div>
      </>
    ),
  });

  // 04 word of the year + topic
  const { word, topic } = bestWords(data);
  if (word)
    s.push({
      key: "word",
      label: "word of the year",
      bg: { tex: "night" },
      body: (
        <>
          {tag(T(), "word of the year")}
          <div className="gothic chrome" style={{ fontSize: Math.min(62, 430 / (word.word.length + 1)), whiteSpace: "nowrap" }}>“{word.word}”</div>
          <div style={{ fontSize: 12, color: "#b9bcc2" }}>
            u said it <span className="acidt mono">{word.count}</span> times.<br />it&apos;s literally ur personality
          </div>
          {topic && (
            <>
              <div style={{ width: "100%", borderTop: "1px dashed var(--chrome5)", margin: "2px 0" }} />
              <div className="lab">the thing u would not shut up about</div>
              <div className="brk" style={{ width: "100%", border: "1.5px solid var(--chrome)", padding: "8px 10px" }}>
                <div className="display acidt" style={{ fontSize: topic.name.length > 14 ? 15 : 20, overflowWrap: "anywhere" }}>{topic.name}</div>
                <div className="mono" style={{ fontSize: 9, color: "var(--chrome5)", marginTop: 4 }}><span style={{ color: "var(--bone)" }}>{topic.count} times</span> · it&apos;s ur whole roadmap at this point</div>
              </div>
            </>
          )}
          {!data.sample && <Corners l="WORDS.TXT" r="▮▮▮▯▯" />}
        </>
      ),
    });

  // 05 top post
  if (data.topPost)
    s.push({
      key: "top",
      label: "the one that ATE",
      bg: { cls: "b-spiral" },
      body: (
        <>
          <div className="display" style={{ fontSize: 26, color: "var(--ink)", background: "var(--bone)", padding: "4px 8px", boxShadow: "3px 3px 0 var(--ink)" }}>the one that<br />ATE 🔥</div>
          {tag(T(), "people loved this the most", "★")}
          <PostPanel post={data.topPost} />
          <div className="burst" style={{ width: 84, position: "absolute", right: 10, bottom: 70 }}>♥<br />{short(data.topPost.likes)}</div>
        </>
      ),
    });

  // 06 flop era (new)
  if (data.flopPost) {
    const f = data.flopPost;
    s.push({
      key: "flop",
      label: "flop era",
      bg: { tex: "tears" },
      dark: true,
      body: (
        <>
          {tag(T(), "flop era")}
          <div className="display" style={{ fontSize: 26, color: "var(--ink)" }}>the one that<br />FLOPPED 🥲</div>
          <PostPanel post={f} />
          <div className="mono" style={{ fontSize: 10, color: "var(--ink)" }}>{f.likes === 0 ? "zero likes. even ur mom left u on read" : `${f.likes} ${f.likes === 1 ? "like" : "likes"}. and one was probably u`}</div>
          <div className="burst" style={{ width: 78, position: "absolute", right: 10, bottom: 36, fontSize: 9, transform: "rotate(-8deg)" }}>it was<br />art<br />tho</div>
        </>
      ),
    });
  }

  // 07 camera roll
  const m = data.media;
  const mediaTotal = m.photos + m.videos + m.gifs;
  s.push({
    key: "media",
    label: "camera roll era",
    bg: { tex: "swirl" },
    dark: true,
    body: mediaTotal ? (
      <>
        <XStar size={54} sparkles={false} to="#2b3cff" style={{ position: "absolute", left: 8, top: 58 }} />
        <div className="display" style={{ fontSize: 24, color: "var(--ink)" }}>camera roll era 📸</div>
        <div style={{ display: "flex", gap: 6 }}>
          <div className="burst" style={{ width: 70 }}>{m.photos}<br />pics</div>
          <div className="burst m" style={{ width: 70 }}>{m.videos}<br />vids</div>
          <div className="burst h" style={{ width: 70 }}>{m.gifs}<br />gifs</div>
        </div>
        <div style={{ width: "100%", background: "var(--ink)", padding: "8px 6px", display: "flex", gap: 5, position: "relative" }}>
          <div style={{ position: "absolute", inset: "2px 0 auto", height: 4, background: "repeating-linear-gradient(90deg,var(--bone) 0 4px,transparent 4px 9px)" }} />
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ flex: 1, height: 70, marginTop: 6, background: m.gallery[i] ? `url(${m.gallery[i]}) center/cover` : ["#f5b3ff", "#a9f0ff", "#e8ffa3"][i], display: "grid", placeItems: "center", font: "700 8px var(--font-mono)", color: "#0a0a0a" }}>
              {!m.gallery[i] && (i === 0 && m.mostLoved ? <>MOST LOVED<br />♥ {short(m.mostLoved.likes)}</> : `FRAME 0${i + 1}`)}
            </div>
          ))}
        </div>
        <div className="mono" style={{ fontSize: 9.5, color: "var(--ink)" }}>{m.photos > 50 ? "ur followers have seen ur lunch. every lunch" : "posting pics like it's a limited drop"}</div>
      </>
    ) : (
      <>
        <div className="display" style={{ fontSize: 24, color: "var(--ink)" }}>camera shy era 🙈</div>
        <div className="burst" style={{ width: 110, fontSize: 14 }}>0<br />pics</div>
        <div className="mono" style={{ fontSize: 10, color: "var(--ink)" }}>u let ur words do the talking. mysterious</div>
      </>
    ),
  });
  T();

  // 08 funniest reply
  if (data.funniestReply)
    s.push({
      key: "funny",
      label: "the reply that sent u",
      bg: { cls: "b-op" },
      body: (
        <>
          <div className="display" style={{ fontSize: 24, background: "var(--ink)", color: "var(--bone)", padding: "5px 8px" }}>the reply that<br /><span className="acidt">sent u</span> 😭</div>
          <PostPanel post={data.funniestReply} />
          <div className="tag">we&apos;re still not ok</div>
        </>
      ),
    });
  T();

  // 09 the one that pressed u
  if (data.pressed) {
    const p = data.pressed;
    s.push({
      key: "pressed",
      label: "the one that pressed u",
      bg: { tex: "molten" },
      body: (
        <>
          {tag(T(), "this one made u heated", "🔥")}
          <div className="display" style={{ fontSize: 27, color: "#fff", textShadow: "0 3px 18px rgba(90,20,0,.7)" }}>the one that<br />pressed u 😤</div>
          <a className="glass" href={`https://x.com/${p.target.username}`} target="_blank" rel="noreferrer" data-no-nav style={{ textAlign: "left", display: "flex", gap: 8, alignItems: "center", textDecoration: "none" }}>
            <Avatar person={p.target} size={30} i={3} />
            <span>
              <span className="mono" style={{ display: "block", fontSize: 9, color: "#ffd9c2", letterSpacing: ".1em" }}>@{p.target.username.toUpperCase()} ↗</span>
              <span style={{ display: "block", fontSize: 12, color: "#fff", lineHeight: 1.3 }}>u replied to them <b>{p.replies}x</b> in one week. unwell behavior.</span>
            </span>
          </a>
          <div className="glass" style={{ padding: "8px 10px", fontSize: 11.5, color: "#fff", textAlign: "left" }}>↳ ur reply: “{p.reply.text.replace(/^(@\w+\s*)+/, "")}”</div>
          <div className="burst m" style={{ width: 78, position: "absolute", right: 12, bottom: 30, fontSize: 9 }}>still<br />mad<br />abt it</div>
        </>
      ),
    });
  }

  // 10 ratio report (new)
  if (data.ratioPost) {
    const r = data.ratioPost;
    s.push({
      key: "ratio",
      label: "ratio report",
      bg: { cls: "b-cobalt" },
      body: (
        <>
          {tag(T(), "ratio report", "📉")}
          <div className="display chrome" style={{ fontSize: 26 }}>u got<br />RATIO&apos;D</div>
          <PostPanel post={r} />
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div className="burst h" style={{ width: 74, fontSize: 9 }}>{r.replies}<br />replies</div>
            <div className="display" style={{ fontSize: 14, color: "#fff" }}>vs</div>
            <div className="burst" style={{ width: 74, fontSize: 9 }}>{r.likes}<br />likes</div>
          </div>
          <div className="mono" style={{ fontSize: 10, color: "#fff" }}>the replies were NOT on ur side bestie</div>
        </>
      ),
    });
  }

  // 11 ride or dies
  const mutual = data.mutualTop5.length >= 2;
  const crew = mutual ? data.mutualTop5 : data.yourTop5;
  if (crew.length)
    s.push({
      key: "yours",
      label: "ur ride or dies",
      bg: { tex: "fine" },
      body: (
        <>
          <div className="display chrome" style={{ fontSize: 26 }}>ur ride<br />or dies 🫶</div>
          <div className="lab">{mutual ? "u reply, they reply back. it's mutual" : "u reply to them. they… don't reply back 💀"}</div>
          <People people={crew} unit={mutual ? "convos" : "replies"} />
        </>
      ),
    });
  T();

  // 12 lowkey obsessed
  if (data.theirTop5.length)
    s.push({
      key: "theirs",
      label: "lowkey obsessed w/ u",
      bg: { tex: "mag" },
      body: (
        <>
          <div className="display lift" style={{ fontSize: 24 }}>lowkey obsessed<br />w/ u 👀</div>
          <div className="lab" style={{ color: "#ffd6f4" }}>they&apos;re in ur replies more than their own</div>
          <div style={{ width: "100%", background: "var(--ink)", padding: "6px 10px" }}>
            <People people={data.theirTop5} unit="times" />
          </div>
        </>
      ),
    });
  T();

  // 13 rhythm
  const max = Math.max(1, ...data.months);
  // Months only mean something when we read the whole year. Otherwise show the hour they post at.
  if (capped)
    s.push({
      key: "rhythm",
      label: "peak hour",
      bg: { tex: "ember" },
      body: (
        <>
          {tag(trk + 1, "peak posting hour")}
          <div className="display" style={{ fontSize: 54, color: "#fff", textShadow: "0 4px 24px rgba(0,0,0,.55)" }}>{formatHour(peakHour)}</div>
          <div className="mono" style={{ fontSize: 11, color: "#fff" }}>{hourVibe(peakHour)}</div>
          <div className="mono" style={{ fontSize: 8, opacity: 0.8 }}>*on ur clock</div>
        </>
      ),
    });
  else s.push({
    key: "rhythm",
    label: "main character month",
    bg: { tex: "ember" },
    body: (
      <>
        <div className="display" style={{ fontSize: 21 }}><span className="acidt">{MONTHS_LONG[data.topMonth]}</span> was ur main<br />character month</div>
        <div style={{ width: "100%", display: "flex", alignItems: "flex-end", gap: 3, height: 110, borderBottom: "1.5px solid var(--chrome)", paddingBottom: 2 }}>
          {data.months.map((v, i) => (
            <div key={i} style={{ flex: 1, height: `${Math.max(3, (v / max) * 100)}%`, background: i === data.topMonth ? "var(--acid)" : i === data.ghostMonth ? "var(--hazard)" : "repeating-linear-gradient(0deg,#8b9097 0 3px,transparent 3px 5px)" }} />
          ))}
        </div>
        <div className="mono" style={{ fontSize: 8, color: "var(--chrome5)", letterSpacing: ".3em", marginTop: -6 }}>{MONTHS.map((x) => x[0]).join(" ")}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, width: "100%" }}>
          <div className="brk" style={{ border: "1.5px solid var(--chrome)", padding: 7 }}>
            <div className="lab">ghost month 👻</div>
            <div className="display" style={{ fontSize: 18, color: "var(--hazard)" }}>{MONTHS[data.ghostMonth]}</div>
            <div className="mono" style={{ fontSize: 8, color: "var(--chrome5)" }}>{data.months[data.ghostMonth]} posts. touched grass?</div>
          </div>
          <div className="brk" style={{ border: "1.5px solid var(--chrome)", padding: 7 }}>
            <div className="lab">peak hour</div>
            <div className="mono acidt" style={{ fontSize: 18, fontWeight: 700 }}>{formatHour(peakHour)}</div>
            <div className="mono" style={{ fontSize: 8, color: "var(--chrome5)" }}>{hourVibe(peakHour)}</div>
          </div>
        </div>
      </>
    ),
  });
  T();

  // 14 hashtag of the year
  const [h1, ...hRest] = data.topHashtags;
  if (h1)
    s.push({
      key: "hashtag",
      label: "hashtag of the year",
      bg: { tex: "blue" },
      body: (
        <>
          {tag(T(), "hashtag of the year", "#")}
          <XStar size={h1.tag.length > 14 ? 150 : 180} />
          <div className="gothic" style={{ fontSize: h1.tag.length > 12 ? 24 : 32, lineHeight: 0.95, background: "var(--acid)", color: "var(--ink)", padding: "4px 10px", boxShadow: "3px 3px 0 var(--ink)", overflowWrap: "anywhere" }}>#{h1.tag}</div>
          <div className="mono" style={{ fontSize: 10, color: "var(--bone)" }}>used {h1.count}x · it owes u rent fr</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            {hRest.slice(0, 2).map((t) => <span key={t.tag} className="tag">#{t.tag} · {t.count}x</span>)}
          </div>
        </>
      ),
    });

  // 15 share
  s.push({ key: "share", label: "post it, bestie", bg: { tex: "neon1" }, noAuto: true, body: <ShareSlide data={data} onReset={onReset} /> });
  return s;
}

/** Progress bars + profile pill + close, drawn on the artboard. */
export function StoryChrome({ data, idx, total, paused = false, live = false, onEnd, onClose }: { data: Wrapped; idx: number; total: number; paused?: boolean; live?: boolean; onEnd?: () => void; onClose?: () => void }) {
  return (
    <>
      <div className="bars">
        {Array.from({ length: total }, (_, i) => (
          <i key={i}>
            {i < idx && <b style={{ width: "100%" }} />}
            {i === idx && (live ? <b key={`f${idx}`} className="run" style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }} onAnimationEnd={onEnd} /> : <b style={{ width: "55%" }} />)}
          </i>
        ))}
      </div>
      <div style={{ position: "absolute", top: 18, left: 10, right: 10, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 30 }}>
        <a className="pill" href={`https://x.com/${data.profile.username}`} target="_blank" rel="noreferrer">
          <Avatar person={data.profile} size={15} />
          <span>@{data.profile.username}</span> ↗
        </a>
        <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
          {data.mode === "demo" && <span className="tag" style={{ padding: "2px 5px" }}>DEMO</span>}
          <button className="xbtn" onClick={onClose} aria-label="Close">✕</button>
        </div>
      </div>
      {data.sample && idx < total - 1 && (
        <div className="mono" style={{ position: "absolute", bottom: 8, left: 0, right: 0, zIndex: 30, display: "flex", justifyContent: "center" }}>
          <span style={{ fontSize: 7.5, background: "var(--ink)", color: "var(--bone)", padding: "2px 7px" }}>{data.sample.postsCapped ? `from ur latest ${data.sample.posts} posts` : `all ur ${data.year} posts`} + {data.sample.postsCapped ? "" : "latest "}{data.sample.replies} replies to u</span>
        </div>
      )}
    </>
  );
}

export default function Story({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const [slides] = useState(() => buildSlides(data, onReset));
  // ?slide=N opens straight on page N, frozen (used to capture each page as a picture).
  const [still] = useState(() => Number(new URLSearchParams(window.location.search).get("slide")) || 0);
  const [idx, setIdx] = useState(() => Math.max(0, Math.min(slides.length - 1, still - 1)));
  const [paused, setPaused] = useState(still > 0);
  const pressAt = useRef(0);
  const slide = slides[idx];

  const go = useCallback((d: number) => setIdx((i) => Math.max(0, Math.min(slides.length - 1, i + d))), [slides.length]);

  // Paint the glitter for the next pages while the reader is busy with this one.
  useEffect(() => {
    warm(slides.slice(idx + 1, idx + 4).flatMap((s) => ("tex" in s.bg ? [s.bg.tex as TextureName] : [])));
  }, [idx, slides]);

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
    <div className="flex h-svh items-center justify-center bg-[#050505] sm:py-6">
      <div
        className="relative h-svh w-full overflow-hidden select-none sm:h-[min(880px,94svh)] sm:w-[430px] sm:rounded-[28px] sm:shadow-2xl"
        onPointerDown={(e) => {
          if (interactive(e.target)) return;
          pressAt.current = Date.now();
          setPaused(true);
        }}
        onPointerUp={(e) => {
          if (interactive(e.target)) return;
          setPaused(false);
          if (Date.now() - pressAt.current > 350) return; // a hold, not a tap
          const r = e.currentTarget.getBoundingClientRect();
          go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
        }}
        onPointerLeave={() => setPaused(false)}
      >
        <Stage bg={slide.bg}>
          <StoryChrome data={data} idx={idx} total={slides.length} paused={paused || still > 0 || !!slide.noAuto} live={!slide.noAuto} onEnd={() => go(1)} onClose={onReset} />
          <div key={slide.key} className={`page ${still ? "" : "enter"} ${slide.dark ? "dk" : ""}`}>{slide.body}</div>
          {idx === 0 && !data.sample && <Corners l="TAP TO SKIP ▶▶" r={`XW-${data.year}-001`} />}
        </Stage>
      </div>
    </div>
  );
}
