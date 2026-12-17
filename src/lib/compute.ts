// Turns a year of raw posts into the Wrapped stats.
// Every data source (demo or real X API) feeds RawYear in here, so the stats are always computed the same way.

import type { Person, PostSummary, RawPost, RawYear, Wrapped, Persona } from "./types";

const FUNNY = /(😂|🤣|💀|😭|\blol+\b|\blmao+\b|\blmfao\b|\bha(ha)+\b|\bdead\b|i'?m crying|screaming)/i;

const STOPWORDS = new Set(
  (
    "the a an and or but if then so to of in on at for with from by is are was were be been being it its this that these those " +
    "i me my we our you your he she they them their his her im i'm it's its dont don't cant can't wont won't just like get got " +
    "have has had do does did not no yes all any some more most very really what when where who why how than too also into out " +
    "up down over about as there here one two can will would should could much many even still only every been us am rt amp " +
    "make made going gonna want need know think thing things way day today time new now you're youre okay wait part yeah lol drop"
  ).split(" "),
);

function engagement(p: RawPost) {
  return p.likes + p.reposts * 2 + p.replies + p.quotes * 2;
}

function summarize(p: RawPost, people?: string[]): PostSummary {
  return {
    id: p.id,
    text: p.text,
    createdAt: p.createdAt,
    likes: p.likes,
    reposts: p.reposts,
    replies: p.replies,
    authorUsername: p.authorUsername,
    authorName: p.authorName,
    people,
    media: p.media.length ? p.media : undefined,
  };
}

function topPeople(counts: Map<string, Person>, self: string): Person[] {
  return [...counts.values()]
    .filter((p) => p.username.toLowerCase() !== self.toLowerCase())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

function bump(map: Map<string, Person>, username: string, extra?: Partial<Person>) {
  const key = username.toLowerCase();
  const cur = map.get(key) ?? { username, count: 0 };
  cur.count += 1;
  if (extra?.name && !cur.name) cur.name = extra.name;
  if (extra?.avatar && !cur.avatar) cur.avatar = extra.avatar;
  map.set(key, cur);
}

export function computeWrapped(raw: RawYear, mode: Wrapped["mode"]): Wrapped {
  const self = raw.profile.username;
  const written = raw.posts.filter((p) => !p.isRepost);
  const originals = written.filter((p) => !p.isReply);
  const replies = written.filter((p) => p.isReply);
  const reposts = raw.posts.filter((p) => p.isRepost);

  // Top post: your own original with the most engagement.
  const topPost = [...(originals.length ? originals : written)].sort((a, b) => engagement(b) - engagement(a))[0];

  // Funniest reply: someone else's reply to you that has laugh energy, ranked by likes.
  const repliesToYou = raw.mentions.filter((m) => m.authorUsername.toLowerCase() !== self.toLowerCase());
  const funny = repliesToYou.filter((m) => FUNNY.test(m.text)).sort((a, b) => b.likes - a.likes)[0];
  const funniestReply = funny ?? [...repliesToYou].sort((a, b) => b.likes - a.likes)[0];

  // Most collaborative post: the post that pulled in the most people (tags + conversation size).
  // Prefer a different post than the top post so the two slides don't repeat.
  const people = (p: RawPost) => new Set([...p.mentions, ...(p.inReplyToUsername ? [p.inReplyToUsername] : [])]).size;
  const collabPool = written.filter((p) => p.id !== topPost?.id && people(p) > 0);
  const collab = [...(collabPool.length ? collabPool : written)].sort(
    (a, b) => people(b) * 20 + b.replies + b.quotes * 2 + b.likes * 0.2 - (people(a) * 20 + a.replies + a.quotes * 2 + a.likes * 0.2),
  )[0];

  // Who YOU talk to: people you reply to or tag.
  const yours = new Map<string, Person>();
  for (const p of written) {
    if (p.inReplyToUsername) bump(yours, p.inReplyToUsername);
    for (const m of new Set(p.mentions)) if (m !== p.inReplyToUsername) bump(yours, m);
  }
  // Pick up names/avatars we learned from their posts.
  for (const m of raw.mentions) {
    const hit = yours.get(m.authorUsername.toLowerCase());
    if (hit) {
      hit.name ??= m.authorName;
      hit.avatar ??= m.authorAvatar;
    }
  }

  // Who talks to YOU: authors of posts mentioning or replying to you.
  const theirs = new Map<string, Person>();
  for (const m of repliesToYou) bump(theirs, m.authorUsername, { name: m.authorName, avatar: m.authorAvatar });

  // Rhythm.
  const months = Array(12).fill(0) as number[];
  const hours = Array(24).fill(0) as number[];
  for (const p of raw.posts) {
    const d = new Date(p.createdAt);
    months[d.getUTCMonth()]++;
    hours[d.getUTCHours()]++;
  }
  const topMonth = months.indexOf(Math.max(...months));
  const peakHour = hours.indexOf(Math.max(...hours));

  // Words & hashtags.
  const words = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const p of written) {
    for (const t of p.hashtags) tags.set(t.toLowerCase(), (tags.get(t.toLowerCase()) ?? 0) + 1);
    const clean = p.text
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[@#]\w+/g, " ")
      .replace(/[^a-z' ]+/g, " ");
    for (const w of clean.split(/\s+/)) {
      if (w.length < 3 || STOPWORDS.has(w)) continue;
      words.set(w, (words.get(w) ?? 0) + 1);
    }
  }
  const topWords = [...words].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([word, count]) => ({ word, count }));
  const topHashtags = [...tags].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([tag, count]) => ({ tag, count }));

  // Media: photos, videos, gifs you posted, and the media post people loved most.
  const mediaPosts = written.filter((p) => p.media.length);
  const count = (t: string) => mediaPosts.reduce((n, p) => n + p.media.filter((m) => m.type === t).length, 0);
  const byLikes = [...mediaPosts].sort((a, b) => b.likes - a.likes);
  const gallery = byLikes.flatMap((p) => p.media.map((m) => m.url).filter((u): u is string => !!u)).slice(0, 6);

  // Time on X — an ESTIMATE. X doesn't share screen time, so we guess from activity:
  // ~12 min of scrolling around each original post, ~4 per reply, ~1 per repost.
  const minutes = originals.length * 12 + replies.length * 4 + reposts.length * 1;
  const hoursOnX = Math.round(minutes / 60);

  const likesReceived = written.reduce((s, p) => s + p.likes, 0);
  const repostsReceived = written.reduce((s, p) => s + p.reposts, 0);

  const base = {
    totals: {
      posts: written.length,
      originals: originals.length,
      replies: replies.length,
      reposts: reposts.length,
      likesReceived,
      repostsReceived,
    },
    peakHour,
    topHashtags,
  };

  return {
    year: raw.year,
    mode,
    profile: raw.profile,
    ...base,
    topPost: topPost ? summarize(topPost) : null,
    funniestReply: funniestReply ? summarize(funniestReply) : null,
    collabPost: collab ? summarize(collab, [...new Set([...(collab.inReplyToUsername ? [collab.inReplyToUsername] : []), ...collab.mentions])]) : null,
    timeOnX: {
      hours: hoursOnX,
      days: Math.round((hoursOnX / 24) * 10) / 10,
      note: "vibes-based estimate — X doesn't share real screen time.",
    },
    yourTop5: topPeople(yours, self),
    theirTop5: topPeople(theirs, self),
    months,
    hours,
    topMonth,
    topWords,
    media: {
      photos: count("photo"),
      videos: count("video"),
      gifs: count("gif"),
      mostLoved: byLikes[0] ? summarize(byLikes[0]) : null,
      gallery,
    },
    persona: pickPersona({ ...base, likesAvg: written.length ? likesReceived / written.length : 0, followers: raw.profile.followers }),
  };
}

function pickPersona(s: {
  totals: Wrapped["totals"];
  peakHour: number;
  topHashtags: { tag: string; count: number }[];
  likesAvg: number;
  followers: number;
}): Persona {
  const { totals, peakHour } = s;
  if (totals.posts < 40)
    return { title: "Lurker Supreme", emoji: "🕵️", blurb: "u see everything. u say nothing. honestly iconic." };
  if (s.likesAvg > 500 || (s.followers > 0 && s.likesAvg / s.followers > 0.05))
    return { title: "Main Character", emoji: "🎬", blurb: "the timeline literally revolves around u. no notes." };
  if (totals.replies > totals.originals * 1.5)
    return { title: "Reply Menace", emoji: "💬", blurb: "other people's threads? ur personal playground." };
  if (peakHour >= 0 && peakHour <= 4)
    return { title: "3AM Menace", emoji: "🦉", blurb: "sleep is for people without opinions." };
  if (peakHour >= 5 && peakHour <= 8)
    return { title: "Sunrise Poster", emoji: "🌅", blurb: "posting before ur coffee even hits. unhinged (complimentary)." };
  if (totals.reposts > totals.originals)
    return { title: "Repost Curator", emoji: "🖼️", blurb: "ur reposts are a whole aesthetic. taste? immaculate." };
  if (s.topHashtags[0] && s.topHashtags[0].count > 15)
    return { title: "Hashtag Era", emoji: "#️⃣", blurb: `#${s.topHashtags[0].tag} owes u rent fr.` };
  return { title: "Certified Yapper", emoji: "🗣️", blurb: "thoughts? posted. lunch? posted. we love the transparency." };
}
