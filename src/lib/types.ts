// Shared shapes used by every data source and by the UI.

export type Media = {
  type: "photo" | "video" | "gif";
  url?: string; // image URL (for videos: the preview frame). Demo data has none.
};

/** One post, in a source-neutral shape. Both the demo generator and the X API adapter produce these. */
export type RawPost = {
  id: string;
  text: string;
  createdAt: string; // ISO date
  authorUsername: string;
  authorName?: string;
  authorAvatar?: string;
  likes: number;
  reposts: number;
  replies: number;
  quotes: number;
  isRepost: boolean;
  isReply: boolean;
  inReplyToUsername?: string;
  mentions: string[]; // usernames tagged in the post (no @)
  hashtags: string[]; // without #
  media: Media[];
};

export type RawProfile = {
  username: string;
  name: string;
  avatar?: string;
  followers: number;
  following: number;
};

/** Everything a data source has to hand over. The stats are computed from this in compute.ts. */
/** Set when we read only the latest part of someone's year. postsCapped = they posted more than we read. */
export type Sample = { posts: number; replies: number; postsCapped: boolean };

export type RawYear = {
  year: number;
  profile: RawProfile;
  posts: RawPost[]; // posts written by the user this year
  mentions: RawPost[]; // other people's posts that mention / reply to the user this year
  people?: { username: string; name?: string; avatar?: string }[]; // everyone we saw, for names + profile pics
  sample?: Sample | null;
};

export type Person = {
  username: string;
  name?: string;
  avatar?: string;
  count: number;
};

export type PostSummary = {
  id: string;
  text: string;
  createdAt: string;
  likes: number;
  reposts: number;
  replies: number;
  authorUsername: string;
  authorName?: string;
  people?: string[];
  media?: Media[];
};

/** The reply where you were most heated (your words), and who set you off. */
export type Pressed = {
  target: Person; // the account you kept replying to
  replies: number; // how many times you replied to them that week
  reply: PostSummary; // your most heated reply
};

export type Persona = {
  title: string;
  emoji: string;
  blurb: string;
};

/** The finished "Wrapped" the UI renders. */
export type Wrapped = {
  /** Shape version (DATA_VERSION in compute.ts). Saved results from an older shape get rebuilt. */
  v: number;
  year: number;
  mode: "demo" | "x";
  profile: RawProfile;
  totals: {
    posts: number; // everything they published (originals + replies + quotes)
    originals: number;
    replies: number;
    reposts: number;
    likesReceived: number;
    repostsReceived: number;
  };
  topPost: PostSummary | null;
  funniestReply: PostSummary | null;
  collabPost: PostSummary | null;
  flopPost: PostSummary | null; // your original post with the least love
  ratioPost: PostSummary | null; // your post where replies beat likes (you got ratioed)
  pressed: Pressed | null;
  topic: { name: string; count: number } | null; // the thing you posted about most
  mutualTop5: Person[]; // you reply to them AND they reply to you (count = both directions)
  timeOnX: { hours: number; days: number; note: string };
  yourTop5: Person[]; // who YOU talk to most
  theirTop5: Person[]; // who talks to YOU most
  months: number[]; // 12 numbers, posts per month
  hours: number[]; // 24 numbers, posts per hour (UTC)
  topMonth: number; // 0-11
  ghostMonth: number; // 0-11, your quietest month so far
  peakHour: number; // 0-23
  topWords: { word: string; count: number }[];
  media: {
    photos: number;
    videos: number;
    gifs: number;
    mostLoved: PostSummary | null; // the photo/video post with the most likes
    gallery: string[]; // up to 6 image URLs from your most-liked media posts
  };
  topHashtags: { tag: string; count: number }[];
  persona: Persona;
  sample?: Sample | null;
  /** "top X% of yappers" among everyone who made a Wrapped. Null until enough people have. */
  yapperRank?: { topPercent: number; among: number } | null;
};
