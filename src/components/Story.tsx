"use client";

import type { Wrapped } from "@/lib/types";
import { Avatar, CountUp, formatHour, MONTHS, MONTHS_LONG, PeopleList, PostCard, Section } from "./bits";
import ShareSection from "./ShareSection";

export default function Story({ data, onReset }: { data: Wrapped; onReset: () => void }) {
  const { profile, totals, timeOnX, persona } = data;
  const maxMonth = Math.max(1, ...data.months);
  const maxHour = Math.max(1, ...data.hours);
  const movies = Math.round(timeOnX.hours / 2);

  return (
    <div className="snap-y-wrap">
      {/* Floating top bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 text-sm mix-blend-difference">
        <span className="truncate font-semibold whitespace-nowrap">𝕏 <span className="hidden sm:inline">wrapped · </span>@{profile.username}</span>
        <div className="pointer-events-auto flex items-center gap-2">
          {data.mode === "demo" && <span className="rounded-full border border-white/40 px-3 py-1 text-[10px] whitespace-nowrap uppercase tracking-widest">Demo data</span>}
          <button onClick={onReset} className="rounded-full border border-white/40 px-3 py-1 text-xs whitespace-nowrap hover:bg-white hover:text-black">
            New ↺
          </button>
        </div>
      </div>

      {/* 1. Intro */}
      <Section className="bg-ink">
        <div className="blob left-[10%] top-[10%] h-[45vh] w-[45vh] bg-violet" />
        <div className="relative">
          <Avatar person={profile} size={96} />
        </div>
        <h2 className="relative mt-8 text-6xl font-bold tracking-tighter sm:text-8xl">
          Hey {profile.name.split(" ")[0]}.
        </h2>
        <p className="relative mt-4 font-serif text-4xl italic text-lime sm:text-5xl">This was your {data.year} on X.</p>
        <p className="relative mt-16 text-sm uppercase tracking-[0.3em] text-white/50 bob">Scroll ↓</p>
      </Section>

      {/* 2. Total posts */}
      <Section className="bg-lime text-ink" label="Total posts">
        <p className="text-[28vw] leading-none font-bold tracking-tighter sm:text-[12rem]">
          <CountUp value={totals.posts} />
        </p>
        <p className="mt-2 font-serif text-3xl italic">posts, replies & quotes. You were busy.</p>
        <div className="mt-10 grid grid-cols-3 gap-3 text-center">
          {[
            ["Originals", totals.originals],
            ["Replies", totals.replies],
            ["Reposts", totals.reposts],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-ink/10 p-4">
              <p className="text-3xl font-bold">{(v as number).toLocaleString()}</p>
              <p className="text-xs uppercase tracking-widest opacity-60">{k}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-lg">
          And the timeline gave back <b>{totals.likesReceived.toLocaleString()} likes</b> ❤️
        </p>
      </Section>

      {/* 3. Time on X */}
      <Section className="bg-violet" label="Time spent on X">
        <p className="text-[26vw] leading-none font-bold tracking-tighter sm:text-[11rem]">
          <CountUp value={timeOnX.hours} />
          <span className="font-serif text-[0.4em] font-normal italic">hrs</span>
        </p>
        <p className="mt-4 text-2xl">
          That&apos;s about <b>{timeOnX.days} full days</b> — or <b>{movies} movies</b> you didn&apos;t watch.
        </p>
        <p className="mt-8 text-sm opacity-60">* {timeOnX.note}</p>
      </Section>

      {/* 4. Top post */}
      {data.topPost && (
        <Section className="bg-pink text-ink" label="Your most highlighted post">
          <h2 className="mb-8 text-5xl font-bold tracking-tighter sm:text-6xl">
            The one that <span className="font-serif font-normal italic">blew up.</span>
          </h2>
          <PostCard post={data.topPost} dark />
        </Section>
      )}

      {/* 5. Funniest reply */}
      {data.funniestReply && (
        <Section className="bg-sun text-ink" label="Funniest reply you got">
          <h2 className="mb-8 text-5xl font-bold tracking-tighter sm:text-6xl">
            Someone said this <span className="font-serif font-normal italic">to you</span> 😂
          </h2>
          <PostCard post={data.funniestReply} />
        </Section>
      )}

      {/* 6. Most collaborated post */}
      {data.collabPost && (
        <Section className="bg-sky text-ink" label="Most collaborative post">
          <h2 className="mb-8 text-5xl font-bold tracking-tighter sm:text-6xl">
            It took a <span className="font-serif font-normal italic">village.</span>
          </h2>
          <PostCard post={data.collabPost} dark />
          {!!data.collabPost.people?.length && (
            <p className="mt-6 text-lg">
              Featuring {data.collabPost.people.slice(0, 4).map((p) => "@" + p).join(", ")}
            </p>
          )}
        </Section>
      )}

      {/* 7. Your 5 humans */}
      <Section className="bg-ink" label="Your favorite 5 humans">
        <h2 className="mb-8 text-5xl font-bold tracking-tighter sm:text-6xl">
          The people <span className="font-serif font-normal italic text-lime">you</span> couldn&apos;t stop talking to.
        </h2>
        <PeopleList people={data.yourTop5} accent="#d4ff3f" />
      </Section>

      {/* 8. They love you */}
      <Section className="bg-pink text-ink" label="You're their favorite">
        <h2 className="mb-8 text-5xl font-bold tracking-tighter sm:text-6xl">
          These 5 humans <span className="font-serif font-normal italic">can&apos;t get enough</span> of you.
        </h2>
        <PeopleList people={data.theirTop5} accent="#0b0b10" />
      </Section>

      {/* 9. Rhythm */}
      <Section className="bg-lime text-ink" label="Your rhythm">
        <h2 className="text-5xl font-bold tracking-tighter sm:text-6xl">
          {MONTHS_LONG[data.topMonth]} was <span className="font-serif font-normal italic">your month.</span>
        </h2>
        <div className="mt-8 flex h-40 items-end gap-1.5">
          {data.months.map((m, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-1 items-end">
                <div
                  className={`w-full rounded-t-md ${i === data.topMonth ? "bg-ink" : "bg-ink/25"}`}
                  style={{ height: `${(m / maxMonth) * 100}%`, minHeight: 4 }}
                />
              </div>
              <span className="text-[10px] font-semibold opacity-60">{MONTHS[i][0]}</span>
            </div>
          ))}
        </div>
        <p className="mt-10 text-2xl">
          Peak posting hour: <b>{formatHour(data.peakHour)}</b> <span className="text-sm opacity-60">(UTC)</span>
        </p>
        <div className="mt-4 flex h-12 items-end gap-[3px]">
          {data.hours.map((h, i) => (
            <div key={i} className={`flex-1 rounded-sm ${i === data.peakHour ? "bg-ink" : "bg-ink/25"}`} style={{ height: `${(h / maxHour) * 100}%`, minHeight: 3 }} />
          ))}
        </div>
      </Section>

      {/* 10. Words */}
      <Section className="bg-violet" label="Your vocabulary">
        <h2 className="mb-8 text-5xl font-bold tracking-tighter sm:text-6xl">
          Words you <span className="font-serif font-normal italic">wore out.</span>
        </h2>
        <div className="flex flex-wrap gap-3">
          {data.topWords.map((w, i) => (
            <span key={w.word} className="rounded-full bg-white/15 px-5 py-2 font-semibold" style={{ fontSize: `${Math.max(16, 34 - i * 2.5)}px` }}>
              {w.word} <span className="text-sm opacity-60">{w.count}</span>
            </span>
          ))}
        </div>
        {data.topHashtags.length > 0 && (
          <p className="mt-8 flex flex-wrap gap-x-3 gap-y-1 text-xl">
            <span>Top hashtags:</span>
            {data.topHashtags.map((h) => (
              <b key={h.tag}>#{h.tag}</b>
            ))}
          </p>
        )}
      </Section>

      {/* 11. Persona */}
      <Section className="bg-ink text-center" label="Your X persona">
        <div className="blob left-1/4 top-1/4 h-[50vh] w-[50vh] bg-pink" />
        <div className="pop relative text-[8rem] leading-none">{persona.emoji}</div>
        <h2 className="relative mt-6 bg-gradient-to-r from-lime via-sky to-pink bg-clip-text text-6xl font-bold tracking-tighter text-transparent sm:text-7xl">
          {persona.title}
        </h2>
        <p className="relative mx-auto mt-4 max-w-md font-serif text-2xl italic text-white/80">{persona.blurb}</p>
      </Section>

      {/* 12. Share */}
      <ShareSection data={data} onReset={onReset} />
    </div>
  );
}
