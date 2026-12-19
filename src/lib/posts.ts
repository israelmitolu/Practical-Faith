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

/** The next twenty posts after one, or the latest. Anyone can read, signed in or not. */
const readFeed = async (after?: Post): Promise<Post[]> => {
  const args = after ? { before: after.created_at, before_id: after.id } : {};
  if (getAccount().email && (await getClient())) return call<Post[]>("feed", args);
  // Without an account there's no need to download the Supabase client.
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/feed`, {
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
  };
};

/* The feed ------------------------------------------------------------------------ */

const PAGE = 20;

export const feed = store({
  posts: [] as Post[],
  state: "loading" as "loading" | "ready" | "failed" | "off",
  /** There's nothing older left to load. */
  done: false,
});

let reading = 0;

/** Brings in what's new at the top, and keeps the older pages already read. */
export const refreshFeed = async (fromScratch = false) => {
  const turn = ++reading;
  if (feed.get().state === "failed") feed.set({ state: "loading" });
  try {
    const latest = await readFeed();
    if (turn !== reading) return;
    const last = latest[latest.length - 1];
    const seen = new Set(latest.map((post) => post.id));
    const older =
      fromScratch || latest.length < PAGE
        ? []
        : feed
            .get()
            .posts.filter((post) => !seen.has(post.id) && post.created_at < last.created_at);
    feed.set({
      posts: [...latest, ...older],
      state: "ready",
      done: latest.length < PAGE || (older.length > 0 && feed.get().done),
    });
  } catch (error) {
    if (turn !== reading) return;
    if (error instanceof PostsAreOff) feed.set({ state: "off", posts: [] });
    else if (feed.get().posts.length === 0) feed.set({ state: "failed" });
  }
};

/** Resolves to whether it worked. */
export const loadOlder = async () => {
  const { posts } = feed.get();
  const turn = ++reading;
  try {
    const older = await readFeed(posts[posts.length - 1]);
    if (turn !== reading) return true;
    const seen = new Set(posts.map((post) => post.id));
    feed.set({
      posts: [...posts, ...older.filter((post) => !seen.has(post.id))],
      done: older.length < PAGE,
    });
    return true;
  } catch {
    return false;
  }
};

const hide = (id: string) =>
  feed.set({ posts: feed.get().posts.filter((post) => post.id !== id) });

/* Someone's own posts --------------------------------------------------------------- */

export type PostStatus = "waiting" | "live" | "hidden" | "removed";
export type Outcome = PostStatus | "no_name" | "too_many" | "banned";

interface Own {
  id: string;
  status: PostStatus;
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
});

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
      ownPosts.set({
        posts: Object.fromEntries(
          rows.map(({ confession_id, id, status }) => [confession_id, { id, status }])
        ),
        moderator,
      });
      if (wanted.length) void refreshFeed(true);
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
    ownPosts.set({ posts: {}, wanted: readWanted(), moderator: false });
    // The feed leaves out whoever this person has blocked.
    if (feed.get().state !== "loading") void refreshFeed(true);
  });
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
  await refreshFeed(true);
};

export const unblock = async (post: Post) => {
  await call("unblock_author", { post: post.id });
  await refreshFeed(true);
};

export interface Review extends Omit<Post, "mine"> {
  status: PostStatus;
  reasons: string[];
}

export const readQueue = () => call<Review[]>("review_queue");
export const readChecksFirstPosts = () => call<boolean>("checks_first_posts");
export const setChecksFirstPosts = (checked: boolean) =>
  call("set_check_first_posts", { checked });
export const decide = async (post: Review, decision: "approve" | "remove" | "ban") => {
  await call("review_post", { post: post.id, decision });
  void refreshFeed(true);
};
