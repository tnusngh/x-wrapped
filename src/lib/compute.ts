// Turns a year of raw posts into the Wrapped stats.
// Every data source (demo or real X API) feeds RawYear in here, so the stats are always computed the same way.

import { FILLER } from "./words";
import type { Person, PostSummary, RawPost, RawYear, Wrapped, Persona } from "./types";

// Signs you were pressed: replies that sound irritated.
const HEATED = /(\bbro\b|\bwhy\b|wrong|no way|\bstop\b|delete this|who asked|\bratio\b|cringe|respectfully|not you|be so fr|what are we doing|this ain'?t it|\bnah\b|😤|🙄|🤡|😒)/i;

const FUNNY = /(😂|🤣|💀|😭|\blol+\b|\blmao+\b|\blmfao\b|\bha(ha)+\b|\bdead\b|i'?m crying|screaming)/i;

// Never make a joke out of these (flop, ratio, funniest reply).
const SAD = /\b(died?|dead body|deaths?|rip|killed|accidents?|injur\w*|hospital\w*|bleeding|blood|messed up|harass\w*|assault\w*|abus\w*|rape\w*|suicid\w*|funeral|passed away|cancer|depress\w*|laid off)\b/i;

const STOPWORDS = new Set(
  (
    "the a an and or but if then so to of in on at for with from by is are was were be been being it its this that these those " +
    "i me my we our you your he she they them their his her im i'm it's its dont don't cant can't wont won't just like get got " +
    "have has had do does did not no yes all any some more most very really what when where who why how than too also into out " +
    "up down over about as there here one two can will would should could much many even still only every been us am rt amp " +
    "make made going gonna want need know think thing things way day today time new now you're youre okay wait part yeah lol drop thanks thank later week month year whole something never soon please sure"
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

/** Bump when the Wrapped shape changes: saved results with a lower version are rebuilt on the next visit. */
export const DATA_VERSION = 3;

export function computeWrapped(raw: RawYear, mode: Wrapped["mode"]): Wrapped {
  const self = raw.profile.username;
  const written = raw.posts.filter((p) => !p.isRepost);
  const originals = written.filter((p) => !p.isReply);
  const replies = written.filter((p) => p.isReply);
  const reposts = raw.posts.filter((p) => p.isRepost);

  // Top post: your own original with the most engagement.
  const topPost = [...(originals.length ? originals : written)].sort((a, b) => engagement(b) - engagement(a))[0];

  // Funniest reply: someone else's reply to you that has laugh energy, ranked by likes.
  const repliesToYou = raw.mentions.filter((m) => !SAD.test(m.text) && m.authorUsername.toLowerCase() !== self.toLowerCase());
  const funny = repliesToYou.filter((m) => FUNNY.test(m.text)).sort((a, b) => b.likes - a.likes)[0];
  const funniestReply = funny ?? [...repliesToYou].sort((a, b) => b.likes - a.likes)[0];

  // Most collaborative post: the post that pulled in the most people (tags + conversation size).
  // Prefer a different post than the top post so the two slides don't repeat.
  const people = (p: RawPost) => new Set([...p.mentions, ...(p.inReplyToUsername ? [p.inReplyToUsername] : [])]).size;
  const collabPool = written.filter((p) => p.id !== topPost?.id && people(p) > 0);
  const collab = [...(collabPool.length ? collabPool : written)].sort(
    (a, b) => people(b) * 20 + b.replies + b.quotes * 2 + b.likes * 0.2 - (people(a) * 20 + a.replies + a.quotes * 2 + a.likes * 0.2),
  )[0];

  // Flop era: your least-loved original (ignore the last 2 days, they're still warming up).
  const settled = originals.filter((p) => Date.now() - new Date(p.createdAt).getTime() > 2 * 86400_000);
  const flop = settled.filter((p) => !SAD.test(p.text)).sort((a, b) => engagement(a) - engagement(b) || +new Date(b.createdAt) - +new Date(a.createdAt))[0];

  // Ratio report: replies beat likes (by the most).
  const ratio = originals.filter((p) => !SAD.test(p.text) && p.replies >= 5 && p.replies > p.likes).sort((a, b) => b.replies - b.likes - (a.replies - a.likes))[0];

  // Topic: the two-word phrase you used most ("ai agents", "side project"); falls back to your 2nd-favourite word.
  const bigrams = new Map<string, number>();
  for (const p of originals) {
    const toks = p.text.toLowerCase().replace(/https?:\/\/\S+/g, " ").replace(/[@#]\w+/g, " ").replace(/[^a-z' ]+/g, " ").split(/\s+/).filter((w) => w.length >= 2 && !STOPWORDS.has(w) && !FILLER.has(w));
    for (let i = 0; i < toks.length - 1; i++) {
      const b = `${toks[i]} ${toks[i + 1]}`;
      bigrams.set(b, (bigrams.get(b) ?? 0) + 1);
    }
  }
  const topBigram = [...bigrams].sort((a, b) => b[1] - a[1])[0];

  // Who YOU talk to: people you reply to or tag.
  const yours = new Map<string, Person>();
  for (const p of written) {
    if (p.inReplyToUsername) bump(yours, p.inReplyToUsername);
    for (const m of new Set(p.mentions)) if (m !== p.inReplyToUsername) bump(yours, m);
  }
  // Pick up names/avatars we learned from their posts and from the API's user list.
  const known = new Map<string, { name?: string; avatar?: string }>();
  for (const p of raw.people ?? []) known.set(p.username.toLowerCase(), p);
  for (const m of raw.mentions) {
    const k = known.get(m.authorUsername.toLowerCase()) ?? {};
    known.set(m.authorUsername.toLowerCase(), { name: k.name ?? m.authorName, avatar: k.avatar ?? m.authorAvatar });
  }
  for (const [key, hit] of yours) {
    hit.name ??= known.get(key)?.name;
    hit.avatar ??= known.get(key)?.avatar;
  }

  // Who talks to YOU: authors of posts mentioning or replying to you.
  const theirs = new Map<string, Person>();
  for (const m of repliesToYou) bump(theirs, m.authorUsername, { name: m.authorName, avatar: m.authorAvatar });

  // Ride or dies: mutuals only. You talk to them AND they talk back; count both directions.
  const mutuals: Person[] = [];
  for (const [key, y] of yours) {
    const t = theirs.get(key);
    if (t) mutuals.push({ username: y.username, name: t.name ?? y.name, avatar: t.avatar ?? y.avatar, count: y.count + t.count });
  }

  // The one that pressed u: the week you kept replying to the same account, heated.
  const weeks = new Map<string, RawPost[]>();
  for (const p of replies) {
    if (!p.inReplyToUsername || p.inReplyToUsername.toLowerCase() === self.toLowerCase()) continue; // replying to ur own thread doesn't count
    const wk = Math.floor(new Date(p.createdAt).getTime() / (7 * 86400_000));
    const key = `${p.inReplyToUsername.toLowerCase()}|${wk}`;
    weeks.set(key, [...(weeks.get(key) ?? []), p]);
  }
  let pressed: Wrapped["pressed"] = null;
  let bestScore = 0;
  for (const group of weeks.values()) {
    const heated = group.filter((p) => HEATED.test(p.text));
    if (!heated.length) continue;
    const score = heated.length * 3 + group.length;
    if (score > bestScore) {
      bestScore = score;
      const who = group[0].inReplyToUsername!;
      const known = theirs.get(who.toLowerCase()) ?? yours.get(who.toLowerCase());
      const hottest = [...heated].sort((a, b) => b.text.length - a.text.length)[0];
      pressed = { target: { username: who, name: known?.name, avatar: known?.avatar, count: group.length }, replies: group.length, reply: summarize(hottest) };
    }
  }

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
  // Quietest month among the months that have happened (ignore the future).
  const lastMonth = raw.posts.length ? Math.max(...raw.posts.map((p) => new Date(p.createdAt).getUTCMonth())) : 11;
  // Skip the month we're still in: it isn't over, so it would always look "quiet".
  const now = new Date();
  const inProgress = raw.year === now.getUTCFullYear() && lastMonth === now.getUTCMonth() && lastMonth > 0;
  const elapsed = months.slice(0, inProgress ? lastMonth : lastMonth + 1);
  const ghostMonth = elapsed.indexOf(Math.min(...elapsed));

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
      if (w.length < 3 || STOPWORDS.has(w) || FILLER.has(w)) continue;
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
    v: DATA_VERSION,
    year: raw.year,
    mode,
    profile: raw.profile,
    sample: raw.sample ?? null,
    ...base,
    topPost: topPost ? summarize(topPost) : null,
    funniestReply: funniestReply ? summarize(funniestReply) : null,
    collabPost: collab ? summarize(collab, [...new Set([...(collab.inReplyToUsername ? [collab.inReplyToUsername] : []), ...collab.mentions])]) : null,
    timeOnX: {
      hours: hoursOnX,
      days: Math.round((hoursOnX / 24) * 10) / 10,
      note: "vibes-based estimate — X doesn't share real screen time.",
    },
    flopPost: flop && flop.id !== topPost?.id ? summarize(flop) : null,
    ratioPost: ratio ? summarize(ratio) : null,
    pressed,
    topic: topBigram && topBigram[1] >= 3 ? { name: topBigram[0], count: topBigram[1] } : topWords[1] ? { name: topWords[1].word, count: topWords[1].count } : null,
    mutualTop5: mutuals.sort((a, b) => b.count - a.count).slice(0, 5),
    ghostMonth,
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
