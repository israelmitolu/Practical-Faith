import { getAccount, getClient, subscribeToAccount, subscribeToSynced, syncSoon } from "./account";
import { readSetting, writeSetting } from "./storage";
import { SUPABASE_KEY, SUPABASE_URL } from "./sync/config";
import type { UserConfession } from "./types";

/*
 * Public posts. A post is one of someone's confessions that everyone can read. The rules
 * are in supabase/migrations; this file asks, and remembers the answers.
 */

export interface Post {
  id: string;
  body: string;
  categories: string[];
  created_at: string;
  name: string;
  avatar: string;
  mine: boolean;
  /** Missing until the project has the feedback migration. */
  hearts?: number;
  hearted?: boolean;
}

/** A post as a confession, for everything that already works with one. */
export const asConfession = (post: Post): UserConfession => ({
  id: post.id,
  text: post.body,
  categories: post.categories,
  createdAt: post.created_at,
});

type Args = Record<string, unknown>;

/** Posts aren't set up on this project. Not worth telling anyone about. */
export class PostsAreOff extends Error {}

const check = (error: { code?: string; message: string } | null) => {
  if (!error) return;
  if (error.code === "PGRST202") throw new PostsAreOff();
  throw error;
};

/** Calls the database as whoever is signed in. */
const call = async <T>(name: string, args: Args = {}): Promise<T> => {
  const client = await getClient();
  if (!client) throw new Error("signed_out");
  const { data, error } = await client.rpc(name, args);
  check(error);
  return data as T;
};

/** Asks for something anyone can read, signed in or not. */
const read = async <T>(name: string, args: Args = {}): Promise<T> => {
  if (getAccount().email) return call<T>(name, args);
  // Without an account there's no need to download the Supabase client.
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const body = await response.json();
  if (!response.ok) check(body);
  return body;
};

/** A value that components can follow. */
const store = <T extends object>(initial: T) => {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (change: Partial<T>) => {
      value = { ...value, ...change };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    isFollowed: () => listeners.size > 0,
  };
};

/* The feed ------------------------------------------------------------------------ */

const PAGE = 20;

/** The latest posts, or only those in a category. */
const makeFeed = (within?: string) => {
  const { get, set, subscribe, isFollowed } = store({
    posts: [] as Post[],
    state: "loading" as "loading" | "ready" | "failed" | "off",
    /** There's nothing older left to load. */
    done: false,
  });
  let reading = 0;

  /** The next twenty posts after one, or the latest. */
  const readPage = (after?: Post) =>
    read<Post[]>("feed", {
      ...(after && { before: after.created_at, before_id: after.id }),
      ...(within && { within }),
    });

  /** Brings in what's new at the top, and keeps the older pages already read. */
  const refresh = async (fromScratch = false) => {
    const turn = ++reading;
    if (get().state === "failed") set({ state: "loading" });
    try {
      const latest = await readPage();
      if (turn !== reading) return;
      const last = latest[latest.length - 1];
      const seen = new Set(latest.map((post) => post.id));
      const older =
        fromScratch || latest.length < PAGE
          ? []
          : get().posts.filter((post) => !seen.has(post.id) && post.created_at < last.created_at);
      set({
        posts: [...latest, ...older],
        state: "ready",
        done: latest.length < PAGE || (older.length > 0 && get().done),
      });
    } catch (error) {
      if (turn !== reading) return;
      if (error instanceof PostsAreOff) set({ state: "off", posts: [] });
      else if (get().state !== "ready") set({ state: "failed" });
    }
  };

  /** Resolves to whether it worked. */
  const loadOlder = async () => {
    const { posts } = get();
    const turn = ++reading;
    try {
      const older = await readPage(posts[posts.length - 1]);
      if (turn !== reading) return true;
      const seen = new Set(posts.map((post) => post.id));
      set({
        posts: [...posts, ...older.filter((post) => !seen.has(post.id))],
        done: older.length < PAGE,
      });
      return true;
    } catch {
      return false;
    }
  };

  const keep = (test: (post: Post) => boolean) => {
    const posts = get().posts.filter(test);
    if (posts.length < get().posts.length) set({ posts });
  };

  const update = (id: string, change: (post: Post) => Partial<Post>) => {
    if (!get().posts.some((post) => post.id === id)) return;
    set({
      posts: get().posts.map((post) => (post.id === id ? { ...post, ...change(post) } : post)),
    });
  };

  return { get, subscribe, isFollowed, refresh, loadOlder, keep, update };
};

export type Feed = ReturnType<typeof makeFeed>;

const feeds = new Map<string, Feed>();

/** Everyone's latest posts, or those in a category. The same one each time. */
export const feedOf = (within = ""): Feed => {
  const feed = feeds.get(within) ?? makeFeed(within);
  feeds.set(within, feed);
  return feed;
};

/** Starts the feeds on screen again. The rest are read afresh when they're next opened. */
const refreshFeeds = async () => {
  await Promise.all([
    ...[...feeds.values()].filter((feed) => feed.isFollowed()).map((feed) => feed.refresh(true)),
    counts.isFollowed() && refreshCounts(),
  ]);
};

const hide = (id: string) => {
  feeds.forEach((feed) => feed.keep((post) => post.id !== id));
  if (counts.isFollowed()) void refreshCounts();
};

/** How many public posts each category has, and how many of those are their own. */
export const counts = store({
  of: {} as Partial<Record<string, { posts: number; mine: number }>>,
});

let counting = 0;

export const refreshCounts = async () => {
  const turn = ++counting;
  try {
    const rows = await read<{ category: string; posts: number; mine: number }[]>("post_counts");
    if (turn !== counting) return;
    counts.set({ of: Object.fromEntries(rows.map(({ category, ...of }) => [category, of])) });
  } catch {
    // Offline, or posts are off. What's on the device is still counted.
  }
};

/* Someone's own posts --------------------------------------------------------------- */

export type PostStatus = "waiting" | "live" | "hidden" | "removed";
export type Outcome = PostStatus | "no_name" | "too_many" | "banned" | "returned";

interface Own {
  id: string;
  status: PostStatus;
  /** Why it came back. Empty if it didn't. */
  note?: string;
  noted_at?: string | null;
  hearts?: number;
}

const readWanted = (): Record<string, boolean> => {
  try {
    const saved: unknown = JSON.parse(readSetting("posting") || "{}");
    return typeof saved === "object" && saved ? (saved as Record<string, boolean>) : {};
  } catch {
    return {};
  }
};

export const ownPosts = store({
  /** By confession. Anything not here is private. */
  posts: {} as Record<string, Own>,
  /** Asked for, and not done yet: they're offline, or haven't signed in. */
  wanted: readWanted(),
  moderator: false,
  /** When the latest note they've read was written. */
  notesRead: readSetting("notesRead"),
});

/** Whether a post has come back with a note they haven't seen. */
export const hasNews = ({ posts, notesRead }: ReturnType<typeof ownPosts.get>) =>
  Object.values(posts).some(({ note, noted_at }) => note && (noted_at ?? "") > notesRead);

export const markNotesRead = () => {
  const latest = Object.values(ownPosts.get().posts)
    .map(({ noted_at }) => noted_at ?? "")
    .reduce((a, b) => (a > b ? a : b), "");
  if (latest <= ownPosts.get().notesRead) return;
  writeSetting("notesRead", latest);
  ownPosts.set({ notesRead: latest });
};

const want = (confessionId: string, isPublic: boolean | undefined) => {
  const wanted = readWanted();
  if (isPublic === undefined) delete wanted[confessionId];
  else wanted[confessionId] = isPublic;
  writeSetting("posting", JSON.stringify(wanted));
  ownPosts.set({ wanted });
};

/** Whether a confession is public, or will be as soon as it can be. */
export const isPublic = ({ posts, wanted }: ReturnType<typeof ownPosts.get>, id: string) =>
  wanted[id] ?? ["live", "waiting"].includes(posts[id]?.status);

/** Makes a confession public or private, now or whenever the account is next reached. */
export const setPublic = (confessionId: string, value: boolean) => {
  const state = ownPosts.get();
  if (isPublic(state, confessionId) === value) return;
  const isAlready = ["live", "waiting"].includes(state.posts[confessionId]?.status);
  want(confessionId, isAlready === value ? undefined : value);
  const post = state.posts[confessionId];
  if (!value && post) hide(post.id);
  syncSoon(0);
};

/** Leaves a post that came back private, and forgets the note. */
export const keepPrivate = (confessionId: string) => {
  const posts = { ...ownPosts.get().posts };
  delete posts[confessionId];
  ownPosts.set({ posts });
  want(confessionId, false);
  syncSoon(0);
};

const outcomes = new Set<(outcome: Outcome) => void>();
/** Calls back with how each attempt to post went. */
export const subscribeToOutcomes = (listener: (outcome: Outcome) => void) => {
  outcomes.add(listener);
  return () => void outcomes.delete(listener);
};

const REFUSALS: string[] = ["no_name", "too_many", "banned"];

const settle = async (confessionId: string, isWanted: boolean) => {
  if (!isWanted) {
    await call("unpublish", { confession: confessionId });
    want(confessionId, undefined);
    return;
  }
  let outcome: Outcome;
  try {
    outcome = await call<PostStatus>("publish", { confession: confessionId });
  } catch (error) {
    const { message } = error as Error;
    if (message === "not_found") return want(confessionId, undefined);
    if (!REFUSALS.includes(message)) throw error;
    outcome = message as Outcome;
  }
  want(confessionId, undefined);
  outcomes.forEach((listener) => listener(outcome));
};

let settling: Promise<void> | null = null;

/** Posts what's waiting to be posted, and asks how the rest are doing. */
const refreshOwn = () => {
  settling ??= (async () => {
    try {
      const wanted = Object.entries(readWanted());
      for (const [id, isWanted] of wanted) await settle(id, isWanted);
      const [rows, moderator] = await Promise.all([
        call<(Own & { confession_id: string })[]>("my_posts"),
        call<boolean>("is_moderator"),
      ]);
      const hadNews = hasNews(ownPosts.get());
      ownPosts.set({
        posts: Object.fromEntries(rows.map(({ confession_id, ...own }) => [confession_id, own])),
        moderator,
      });
      // Any of theirs that has gone since the feeds were read.
      const live = new Set(rows.filter((row) => row.status === "live").map(({ id }) => id));
      feeds.forEach((feed) => feed.keep((post) => !post.mine || live.has(post.id)));
      if (!hadNews && hasNews(ownPosts.get())) outcomes.forEach((tell) => tell("returned"));
      if (wanted.length) void refreshFeeds();
      else if (counts.isFollowed()) void refreshCounts();
    } catch {
      // Offline, or posts are off. It's tried again after the next sync.
    } finally {
      settling = null;
    }
  })();
  return settling;
};

/** Starts following the account. */
export const startPosts = () => {
  subscribeToSynced(() => void refreshOwn());
  let who = getAccount().email;
  subscribeToAccount(() => {
    const { email } = getAccount();
    if (email === who) return;
    who = email;
    ownPosts.set({
      posts: {},
      wanted: readWanted(),
      moderator: false,
      notesRead: readSetting("notesRead"),
    });
    // The feed leaves out whoever this person has blocked.
    void refreshFeeds();
  });
};

/**
 * Posts with someone's own words the way they are on this device. The server only has them
 * after the next sync, and they may have just changed or deleted something.
 */
export const withOwnWords = (
  posts: Post[],
  own: UserConfession[],
  { posts: theirs }: ReturnType<typeof ownPosts.get>,
  within?: string
): Post[] => {
  const ids = new Map(Object.entries(theirs).map(([confessionId, { id }]) => [id, confessionId]));
  const words = new Map(own.map((confession) => [confession.id, confession]));
  return posts.flatMap((post) => {
    const id = post.mine && ids.get(post.id);
    if (!id) return [post];
    const now = words.get(id);
    if (!now || (within && !now.categories.some((name) => name.toLowerCase() === within))) return [];
    return [{ ...post, body: now.text, categories: now.categories }];
  });
};

/* Hearts --------------------------------------------------------------------------- */

const updateEverywhere = (id: string, change: (post: Post) => Partial<Post>) =>
  feeds.forEach((feed) => feed.update(id, change));

/** What they want for each post that's being sent. */
const hearting = new Map<string, boolean>();

/** Gives a heart or takes it back. It shows at once, and is undone if it doesn't work. */
export const heart = async ({ id, hearted: before = false }: Post) => {
  const show = (hearted: boolean) =>
    updateEverywhere(id, (post) => ({
      hearted,
      hearts: (post.hearts ?? 0) + Number(hearted) - Number(!!post.hearted),
    }));
  const isSending = hearting.has(id);
  hearting.set(id, !before);
  show(!before);
  // A change of mind goes out after the one that's on its way.
  if (isSending) return;
  let saved = before;
  try {
    while (hearting.get(id) !== saved) {
      const hearted = !saved;
      const hearts = await call<number>("heart_post", { post: id, hearted });
      saved = hearted;
      if (hearting.get(id) === saved) updateEverywhere(id, () => ({ hearted, hearts }));
    }
  } catch (error) {
    show(saved);
    throw error;
  } finally {
    hearting.delete(id);
  }
};

/* Looking after it ----------------------------------------------------------------- */

export const REASONS = [
  { value: "spam", label: "Spam or advertising" },
  { value: "hurtful", label: "Hurtful or inappropriate" },
  { value: "other", label: "Something else" },
] as const;

export const report = async (post: Post, why: string) => {
  await call("report_post", { post: post.id, why });
  hide(post.id);
};

export const block = async (post: Post) => {
  await call("block_author", { post: post.id });
  await refreshFeeds();
};

export const unblock = async (post: Post) => {
  await call("unblock_author", { post: post.id });
  await refreshFeeds();
};

export interface Review extends Omit<Post, "mine"> {
  status: PostStatus;
  reasons: string[];
  /** What its author was told last time, if this is another try. */
  note?: string;
}

export const readQueue = () => call<Review[]>("review_queue");
export const readChecksFirstPosts = () => call<boolean>("checks_first_posts");
export const setChecksFirstPosts = (checked: boolean) =>
  call("set_check_first_posts", { checked });
export type Decision =
  | { decision: "approve" | "ban" }
  /** Sent back, with what its author should know. */
  | { decision: "return"; reason: string };

export const decide = async (post: Review, decision: Decision) => {
  await call("review_post", { post: post.id, ...decision });
  void refreshFeeds();
};
