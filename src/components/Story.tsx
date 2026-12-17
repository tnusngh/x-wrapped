"use client";

import type { Wrapped } from "@/lib/types";
import { Avatar, CountUp, formatHour, MONTHS, MONTHS_LONG, PeopleList, PostCard, Section } from "./bits";
import ShareSection from "./ShareSection";

const H2 = "text-4xl font-semibold tracking-tighter sm:text-6xl";
const EM = "font-serif font-normal italic";

export default function Story({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const { profile, totals, timeOnX, persona } = data;
  const maxMonth = Math.max(1, ...data.months);
  const maxHour = Math.max(1, ...data.hours);

  return (
    <div className="snap-y-wrap">
      {/* Top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between bg-gradient-to-b from-black via-black/80 to-transparent px-6 py-5 text-sm">
        <a
          href={`https://x.com/${profile.username}`}
          target="_blank"
          rel="noreferrer"
          className="flex min-w-0 items-center gap-2.5 transition hover:opacity-80"
          title="Open profile on X"
        >
          <Avatar person={profile} size={28} />
          <span className="truncate font-semibold tracking-tight">@{profile.username}</span>
          <span className="text-muted">↗</span>
        </a>
        <div className="flex shrink-0 items-center gap-4">
          {data.mode === "demo" && <span className="text-xs uppercase tracking-widest text-muted">Demo</span>}
          <button onClick={onReset} className="text-sm text-muted transition hover:text-paper">
            Start over
          </button>
        </div>
      </div>

      {/* Intro */}
      <Section>
        <div className="glow left-1/2 top-1/2 h-[80vh] w-[80vh] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative">
          <Avatar person={profile} size={72} />
        </div>
        <h2 className="relative mt-8 text-5xl font-semibold tracking-tighter break-words sm:text-7xl">@{profile.username}</h2>
        <p className={`relative mt-3 text-3xl text-muted sm:text-4xl ${EM}`}>your {data.year} on X.</p>
        <p className="bob relative mt-20 text-xs uppercase tracking-[0.35em] text-muted">Scroll</p>
      </Section>

      {/* Total posts */}
      <Section label="Total posts">
        <p className="text-[26vw] leading-none font-semibold tracking-tighter tabular-nums sm:text-[11rem]">
          <CountUp value={totals.posts} />
        </p>
        <p className={`mt-3 text-2xl text-muted ${EM}`}>posts, replies and quotes.</p>
        <div className="mt-12 grid grid-cols-3 border-y border-line">
          {[
            ["Originals", totals.originals],
            ["Replies", totals.replies],
            ["Reposts", totals.reposts],
          ].map(([k, v], i) => (
            <div key={k} className={`py-5 ${i ? "border-l border-line pl-5" : ""}`}>
              <p className="text-2xl font-semibold tabular-nums">{(v as number).toLocaleString()}</p>
              <p className="mt-1 text-xs uppercase tracking-widest text-muted">{k}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-muted">
          <span className="text-paper">{totals.likesReceived.toLocaleString()}</span> likes received.
        </p>
      </Section>

      {/* Time on X */}
      <Section label="Time on X">
        <p className="text-[24vw] leading-none font-semibold tracking-tighter tabular-nums sm:text-[10rem]">
          <CountUp value={timeOnX.hours} />
          <span className={`ml-2 text-[0.3em] text-muted ${EM}`}>hours</span>
        </p>
        <p className="mt-6 text-xl text-muted">
          About <span className="text-paper">{timeOnX.days} days</span> spent on the timeline.
        </p>
        <p className="mt-10 text-xs text-white/35">{timeOnX.note}</p>
      </Section>

      {data.topPost && (
        <Section label="Most highlighted post">
          <h2 className={`mb-8 ${H2}`}>
            The one people <span className={EM}>loved.</span>
          </h2>
          <PostCard post={data.topPost} />
        </Section>
      )}

      {data.funniestReply && (
        <Section label="Funniest reply">
          <h2 className={`mb-8 ${H2}`}>
            Someone said this <span className={EM}>to you.</span>
          </h2>
          <PostCard post={data.funniestReply} />
        </Section>
      )}

      {data.collabPost && (
        <Section label="Most collaborative post">
          <h2 className={`mb-8 ${H2}`}>
            Better <span className={EM}>together.</span>
          </h2>
          <PostCard post={data.collabPost} />
          {!!data.collabPost.people?.length && (
            <p className="mt-5 text-muted">With {data.collabPost.people.slice(0, 4).map((p) => "@" + p).join(", ")}</p>
          )}
        </Section>
      )}

      <Section label="Your favorite 5">
        <h2 className={`mb-8 ${H2}`}>
          The people <span className={EM}>you</span> talked to most.
        </h2>
        <PeopleList people={data.yourTop5} />
      </Section>

      <Section label="You're their favorite">
        <h2 className={`mb-8 ${H2}`}>
          The people who talked <span className={EM}>to you</span> most.
        </h2>
        <PeopleList people={data.theirTop5} />
      </Section>

      <Section label="Your rhythm">
        <h2 className={H2}>
          {MONTHS_LONG[data.topMonth]} was <span className={EM}>your month.</span>
        </h2>
        <div className="mt-10 flex h-36 items-end gap-1.5">
          {data.months.map((m, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center gap-2">
              <div className="flex w-full flex-1 items-end">
                <div className={`w-full rounded-sm ${i === data.topMonth ? "bg-paper" : "bg-white/15"}`} style={{ height: `${(m / maxMonth) * 100}%`, minHeight: 3 }} />
              </div>
              <span className="text-[10px] text-muted">{MONTHS[i][0]}</span>
            </div>
          ))}
        </div>
        <p className="mt-12 text-xl">
          Most active at <span className={EM}>{formatHour(data.peakHour)}</span> <span className="text-sm text-muted">UTC</span>
        </p>
        <div className="mt-4 flex h-10 items-end gap-[3px]">
          {data.hours.map((h, i) => (
            <div key={i} className={`flex-1 rounded-sm ${i === data.peakHour ? "bg-paper" : "bg-white/15"}`} style={{ height: `${(h / maxHour) * 100}%`, minHeight: 2 }} />
          ))}
        </div>
      </Section>

      <Section label="Most used words">
        <h2 className={`mb-8 ${H2}`}>
          In your <span className={EM}>own words.</span>
        </h2>
        <ol className="grid grid-cols-2 gap-x-8 border-t border-line">
          {data.topWords.map((w, i) => (
            <li key={w.word} className="flex items-baseline justify-between border-b border-line py-3">
              <span className="text-lg">
                <span className="mr-3 text-sm text-muted">{i + 1}</span>
                {w.word}
              </span>
              <span className="text-sm text-muted tabular-nums">{w.count}</span>
            </li>
          ))}
        </ol>
        {data.topHashtags.length > 0 && (
          <p className="mt-8 flex flex-wrap gap-x-3 gap-y-1 text-muted">
            <span>Top hashtags</span>
            {data.topHashtags.map((h) => (
              <span key={h.tag} className="text-paper">
                #{h.tag}
              </span>
            ))}
          </p>
        )}
      </Section>

      <Section className="text-center" label="Your X persona">
        <div className="glow left-1/2 top-1/2 h-[80vh] w-[80vh] -translate-x-1/2 -translate-y-1/2" />
        <h2 className={`relative text-6xl tracking-tight sm:text-8xl ${EM}`}>{persona.title}</h2>
        <p className="relative mx-auto mt-6 max-w-md text-lg text-muted">{persona.blurb}</p>
      </Section>

      <ShareSection data={data} onReset={onReset} />
    </div>
  );
}
