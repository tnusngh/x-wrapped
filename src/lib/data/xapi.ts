// REAL data source: the official X API v2. Used automatically when X_BEARER_TOKEN is set in .env.local.
// Docs: https://docs.x.com/x-api
//
// Cost control: every page of 100 posts is a billed read. X_MAX_PAGES (default 5 = up to 500 of the
// user's posts) and X_MAX_MENTION_PAGES (default 3 = up to 300 mentions) cap how much one Wrapped can cost.

import type { RawPost, RawYear } from "../types";

const API = "https://api.x.com/2";

export class XApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type XUser = { id: string; username: string; name: string; profile_image_url?: string; public_metrics?: { followers_count: number; following_count: number } };
type XTweet = {
  id: string;
  text: string;
  created_at: string;
  author_id?: string;
  in_reply_to_user_id?: string;
  public_metrics?: { like_count: number; retweet_count: number; reply_count: number; quote_count: number };
  entities?: { mentions?: { username: string }[]; hashtags?: { tag: string }[] };
  referenced_tweets?: { type: "retweeted" | "quoted" | "replied_to"; id: string }[];
  attachments?: { media_keys?: string[] };
};
type XMedia = { media_key: string; type: "photo" | "video" | "animated_gif"; url?: string; preview_image_url?: string };
type XPage = { data?: XTweet[]; includes?: { users?: XUser[]; media?: XMedia[] }; meta?: { next_token?: string }; errors?: { detail?: string }[] };

async function x<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 401 || res.status === 403) throw new XApiError("The X API rejected our key. Check X_BEARER_TOKEN and your plan's access level.", res.status);
  if (res.status === 429) throw new XApiError("We hit X's rate limit. Try again in a few minutes.", 429);
  if (!res.ok) throw new XApiError(`X API error (${res.status}).`, res.status);
  return res.json() as Promise<T>;
}

const TWEET_FIELDS = "tweet.fields=created_at,public_metrics,entities,in_reply_to_user_id,referenced_tweets,author_id,attachments";
const MEDIA_FIELDS = "media.fields=type,url,preview_image_url";
const USER_FIELDS = "user.fields=name,username,profile_image_url";

async function pages(basePath: string, token: string, maxPages: number) {
  const tweets: XTweet[] = [];
  const users = new Map<string, XUser>();
  const media = new Map<string, XMedia>();
  let next: string | undefined;
  for (let i = 0; i < maxPages; i++) {
    const page = await x<XPage>(`${basePath}${next ? `&pagination_token=${next}` : ""}`, token);
    for (const t of page.data ?? []) tweets.push(t);
    for (const u of page.includes?.users ?? []) users.set(u.id, u);
    for (const m of page.includes?.media ?? []) media.set(m.media_key, m);
    next = page.meta?.next_token;
    if (!next) break;
  }
  return { tweets, users, media };
}

function toRaw(t: XTweet, users: Map<string, XUser>, fallbackAuthor?: XUser, media?: Map<string, XMedia>): RawPost {
  const author = (t.author_id && users.get(t.author_id)) || fallbackAuthor;
  const refs = t.referenced_tweets ?? [];
  const isRepost = refs.some((r) => r.type === "retweeted");
  const isReply = refs.some((r) => r.type === "replied_to");
  const m = t.public_metrics;
  return {
    id: t.id,
    text: t.text,
    createdAt: t.created_at,
    authorUsername: author?.username ?? "unknown",
    authorName: author?.name,
    authorAvatar: author?.profile_image_url,
    likes: m?.like_count ?? 0,
    reposts: m?.retweet_count ?? 0,
    replies: m?.reply_count ?? 0,
    quotes: m?.quote_count ?? 0,
    isRepost,
    isReply,
    inReplyToUsername: t.in_reply_to_user_id ? users.get(t.in_reply_to_user_id)?.username : undefined,
    mentions: (t.entities?.mentions ?? []).map((x) => x.username),
    hashtags: (t.entities?.hashtags ?? []).map((x) => x.tag),
    media: (t.attachments?.media_keys ?? [])
      .map((k) => media?.get(k))
      .filter((m): m is XMedia => !!m)
      .map((m) => ({ type: m.type === "animated_gif" ? "gif" : m.type, url: m.url ?? m.preview_image_url })),
  };
}

export async function getXYear(username: string, year: number, token: string): Promise<RawYear> {
  const maxPages = Number(process.env.X_MAX_PAGES ?? 5);
  const maxMentionPages = Number(process.env.X_MAX_MENTION_PAGES ?? 3);

  const lookup = await x<{ data?: XUser; errors?: unknown[] }>(
    `/users/by/username/${encodeURIComponent(username)}?user.fields=name,username,profile_image_url,public_metrics`,
    token,
  );
  const user = lookup.data;
  if (!user) throw new XApiError(`Couldn't find @${username} on X.`, 404);

  const startTime = `${year}-01-01T00:00:00Z`;
  const endTime = new Date(Math.min(Date.now() - 30_000, Date.UTC(year + 1, 0, 1))).toISOString();
  const range = `start_time=${startTime}&end_time=${endTime}`;

  const [own, ment] = await Promise.all([
    pages(`/users/${user.id}/tweets?max_results=100&${range}&${TWEET_FIELDS}&expansions=in_reply_to_user_id,attachments.media_keys&${USER_FIELDS}&${MEDIA_FIELDS}`, token, maxPages),
    pages(`/users/${user.id}/mentions?max_results=100&${range}&${TWEET_FIELDS}&expansions=author_id&${USER_FIELDS}`, token, maxMentionPages),
  ]);

  const allUsers = new Map([...own.users, ...ment.users]);
  allUsers.set(user.id, user);

  return {
    year,
    profile: {
      username: user.username,
      name: user.name,
      avatar: user.profile_image_url?.replace("_normal", "_400x400"),
      followers: user.public_metrics?.followers_count ?? 0,
      following: user.public_metrics?.following_count ?? 0,
    },
    posts: own.tweets.map((t) => toRaw(t, allUsers, user, own.media)),
    mentions: ment.tweets.map((t) => toRaw(t, allUsers)),
  };
}
