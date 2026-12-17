// DEMO data source: invents a believable year of posts for any username, with no API key.
// The same username always gets the same result (seeded random), so demos are repeatable.
// Everything here is FAKE and the UI labels it as demo data.

import type { RawPost, RawYear } from "../types";

function seeded(str: string) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FRIENDS = [
  ["alexkim", "Alex Kim"],
  ["mayapatel", "Maya Patel"],
  ["jordanlee", "Jordan Lee"],
  ["rohanmehta", "Rohan Mehta"],
  ["sarahwu", "Sarah Wu"],
  ["danielcruz", "Daniel Cruz"],
  ["ninashah", "Nina Shah"],
  ["omarfarouk", "Omar Farouk"],
  ["emmaliu", "Emma Liu"],
  ["arjunrao", "Arjun Rao"],
  ["lucasmoreau", "Lucas Moreau"],
  ["zoeclark", "Zoe Clark"],
  ["ishaanv", "Ishaan Verma"],
  ["clairebrooks", "Claire Brooks"],
];

const ORIGINALS = [
  "hot take: shipping on a friday is a personality trait",
  "just mass-deleted 40 browser tabs and i feel reborn",
  "nobody tells you the hardest part of building is naming the repo",
  "this is your sign to finally launch the side project",
  "spent 3 hours automating a task that takes 4 minutes. worth it",
  "the best growth hack is still just being genuinely helpful",
  "if your landing page needs a tutorial, it's not a landing page",
  "coffee count today: yes",
  "built something cool this weekend, thread below 🧵",
  "unpopular opinion: dark mode is a lifestyle, not a setting",
  "every startup is just a spreadsheet with ambition",
  "learning in public > waiting until you're an expert",
  "my code works and i have no idea why. not touching it",
  "the timeline is undefeated today",
  "reminder: done is better than perfect",
  "we're so back",
  "it's giving launch week energy",
  "posting this before i overthink it",
  "small wins compound. keep going",
  "AI wrote my code, I wrote the bugs. teamwork",
  "ai agents are going to replace my standups and honestly good",
  "spent the whole weekend on ai agents instead of sleeping",
  "hot take: ai agents are just interns that never get tired",
  "my side project hit 100 users and i'm acting like it's a unicorn",
  "side project update: renamed it for the 4th time",
  "landing page v6 is live. v7 drops tomorrow probably",
];

const REPLIES = [
  "this is so real",
  "100% agree with this",
  "wait this is genius",
  "saving this forever",
  "okay but why is this so accurate",
  "congrats!! well deserved",
  "need a part 2 asap",
  "you're cooking fr",
  "the way i felt this",
  "drop the link!!",
];

const HEATED_REPLIES = [
  "bro what are we doing here",
  "respectfully, no",
  "who asked 😭",
  "this ain't it and you know it",
  "be so fr right now",
  "nah delete this",
  "why would you post this 🙄",
];

const FUNNY_REPLIES = [
  "LMAO i'm crying at the second line 😭",
  "this tweet has no business being this funny 💀",
  "i read this out loud and got kicked out of the cafe 😂",
  "lmao the accuracy is violent",
  "deleting my account because i'll never write anything this good 🤣",
  "haha this is literally my whole personality",
];

const HASHTAGS = ["buildinpublic", "indiehackers", "growth", "startups", "ai", "100daysofcode", "launch"];

export async function getDemoYear(username: string, year: number): Promise<RawYear> {
  const rand = seeded(username.toLowerCase());
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const int = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));

  // Give each friend a "closeness" weight so top-5 lists look natural.
  const friends = FRIENDS.map(([u, n]) => ({ u, n, w: rand() ** 2 })).sort((a, b) => b.w - a.w);
  const weightedFriend = () => friends[Math.min(friends.length - 1, Math.floor(rand() ** 2.2 * friends.length))];

  const activity = 0.6 + rand() * 1.6; // how much this account posts
  const fame = 0.3 + rand() ** 2 * 6; // how much engagement they get
  const peakHour = pick([1, 2, 9, 11, 14, 17, 20, 22, 23]);
  const busyMonth = int(0, 11);

  // Year so far: if it's the current year, stop at today.
  const end = Math.min(Date.now(), Date.UTC(year, 11, 31, 23, 59));
  const start = Date.UTC(year, 0, 1);

  const total = Math.floor(int(260, 900) * activity);
  const posts: RawPost[] = [];
  for (let i = 0; i < total; i++) {
    let t = start + rand() * (end - start);
    const d = new Date(t);
    // Nudge toward the busy month and the peak hour.
    if (rand() < 0.1) d.setUTCMonth(busyMonth);
    const hour = rand() < 0.55 ? (peakHour + int(-2, 2) + 24) % 24 : int(0, 23);
    d.setUTCHours(hour, int(0, 59));
    t = Math.min(d.getTime(), end);

    const kind = rand();
    const isRepost = kind < 0.18;
    const isReply = !isRepost && kind < 0.55;
    const friend = weightedFriend();
    const tagged = !isRepost && rand() < 0.22 ? [weightedFriend().u, ...(rand() < 0.3 ? [weightedFriend().u] : [])] : [];
    const hashtags = !isRepost && rand() < 0.2 ? [pick(HASHTAGS)] : [];
    const heatedReply = isReply && (friend.u === friends[friends.length - 1].u ? rand() < 0.7 : rand() < 0.04);
    const text = isRepost
      ? `RT @${friend.u}: ${pick(ORIGINALS)}`
      : isReply
        ? `@${friend.u} ${heatedReply ? pick(HEATED_REPLIES) : pick(REPLIES)}`
        : `${pick(ORIGINALS)}${tagged.length ? " " + tagged.map((x) => "@" + x).join(" ") : ""}${hashtags.length ? " #" + hashtags[0] : ""}`;
    const mediaRoll = rand();
    const media: RawPost["media"] =
      isRepost || isReply ? [] : mediaRoll < 0.14 ? Array.from({ length: rand() < 0.25 ? int(2, 4) : 1 }, () => ({ type: "photo" as const })) : mediaRoll < 0.2 ? [{ type: "video" }] : mediaRoll < 0.23 ? [{ type: "gif" }] : [];
    const viral = rand() < 0.02 ? int(8, 30) : media.length ? 1.6 : 1;
    const base = isReply ? 0.15 : 1;
    posts.push({
      id: `demo-${i}`,
      text,
      createdAt: new Date(t).toISOString(),
      authorUsername: username,
      likes: isRepost ? 0 : Math.floor(rand() * 40 * fame * base * viral),
      reposts: isRepost ? 0 : Math.floor(rand() * 8 * fame * base * viral),
      replies: isRepost ? 0 : Math.floor(rand() * 10 * fame * base * viral),
      quotes: isRepost ? 0 : Math.floor(rand() * 2 * fame * base * viral),
      isRepost,
      isReply,
      inReplyToUsername: isReply ? friend.u : undefined,
      mentions: isReply ? [friend.u, ...tagged] : tagged,
      hashtags,
      media,
    });
  }

  // Other people talking to you. Their closeness is shuffled a bit so "your top 5" ≠ "their top 5".
  const mentions: RawPost[] = [];
  const fanCount = Math.floor(total * (0.4 + rand() * 0.6));
  for (let i = 0; i < fanCount; i++) {
    const f = rand() < 0.7 ? weightedFriend() : pick(friends);
    const funny = rand() < 0.12;
    mentions.push({
      id: `demo-m-${i}`,
      text: `@${username} ${funny ? pick(FUNNY_REPLIES) : pick(REPLIES)}`,
      createdAt: new Date(start + rand() * (end - start)).toISOString(),
      authorUsername: f.u,
      authorName: f.n,
      likes: Math.floor(rand() * 25 * fame * (funny ? 3 : 1)),
      reposts: 0,
      replies: Math.floor(rand() * 4),
      quotes: 0,
      isRepost: false,
      isReply: true,
      inReplyToUsername: username,
      mentions: [username],
      hashtags: [],
      media: [],
    });
  }

  // Simulate a short "fetching" delay so the loading animation is visible.
  await new Promise((r) => setTimeout(r, 900));

  return {
    year,
    profile: {
      username,
      name: username.charAt(0).toUpperCase() + username.slice(1),
      // Real public profile picture (via unavatar.io) even in demo mode; falls back to initials if missing.
      avatar: `https://unavatar.io/x/${encodeURIComponent(username)}?fallback=false`,
      followers: Math.floor(200 + rand() ** 2 * 20000 * fame),
      following: int(100, 1500),
    },
    posts,
    mentions,
  };
}
