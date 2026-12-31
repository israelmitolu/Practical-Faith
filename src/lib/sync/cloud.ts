import { createClient } from "@supabase/supabase-js";
import type { UserConfession } from "@/lib/types";
import { SESSION_KEY, SUPABASE_KEY, SUPABASE_URL } from "./config";
import type { Changes, Saved } from "./merge";

/*
 * Everything that talks to Supabase. Loaded only when someone signs in or already
 * has, so nobody else downloads it.
 */

export const client = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storageKey: SESSION_KEY, flowType: "pkce" },
});

const PAGE = 1000;

/** Reads a whole table. A missing row means "deleted", so a partial read must fail. */
const readAll = async <T>(table: string, columns: string, key: string) => {
  const rows: T[] = [];
  for (;;) {
    const { data, count, error } = await client
      .from(table)
      .select(columns, { count: "exact" })
      .order(key)
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as T[]));
    if (rows.length >= (count ?? 0)) return rows;
    if (data.length === 0) throw new Error(`Couldn't read all of ${table}`);
  }
};

interface ConfessionRow {
  id: string;
  text: string;
  categories: string[];
  created_at: string | null;
}

const toIso = (value: string | null) => {
  const time = Date.parse(value ?? "");
  return Number.isNaN(time) ? null : new Date(time).toISOString();
};

/** Undefined when the project hasn't had the migration for it, so that the rest still syncs. */
const readWord = async () => {
  const { data, error } = await client.from("profiles").select("word");
  if (error?.code === "42703") return undefined;
  if (error) throw error;
  return (data[0]?.word as string | undefined) ?? "";
};

/** What the signed-in person's account holds. */
export const pull = async (): Promise<Saved> => {
  const [confessions, days, profiles, word] = await Promise.all([
    readAll<ConfessionRow>("confessions", "id,text,categories,created_at", "id"),
    readAll<{ day: string }>("confessed_days", "day", "day"),
    readAll<{ name: string; avatar: string }>("profiles", "name,avatar", "user_id"),
    readWord(),
  ]);
  return {
    confessions: confessions.map(
      ({ created_at, ...rest }): UserConfession => ({
        ...rest,
        createdAt: toIso(created_at) ?? "",
      })
    ),
    days: days.map(({ day }) => day),
    name: profiles[0]?.name ?? "",
    avatar: profiles[0]?.avatar ?? "",
    word,
  };
};

const inBatches = async <T>(
  items: T[],
  send: (batch: T[]) => PromiseLike<{ error: unknown }>
) => {
  for (let i = 0; i < items.length; i += 100) {
    const { error } = await send(items.slice(i, i + 100));
    if (error) throw error;
  }
};

/**
 * Sends changes to the account. Safe to repeat if it is cut off halfway. Resolves to whether
 * the word for the year could be kept: a project without the latest migration refuses some,
 * and that mustn't hold up everything else.
 */
export const push = async (userId: string, changes: Changes) => {
  await inBatches(
    changes.saveConfessions.map(({ id, text, categories, createdAt }) => ({
      user_id: userId,
      id,
      text,
      categories,
      created_at: toIso(createdAt),
    })),
    (rows) => client.from("confessions").upsert(rows)
  );
  await inBatches(changes.removeConfessions, (ids) =>
    client.from("confessions").delete().in("id", ids)
  );
  await inBatches(
    changes.addDays.map((day) => ({ user_id: userId, day })),
    (rows) => client.from("confessed_days").upsert(rows)
  );
  await inBatches(changes.removeDays, (days) =>
    client.from("confessed_days").delete().in("day", days)
  );
  if (changes.profile) {
    const { error } = await client
      .from("profiles")
      .upsert({ user_id: userId, ...changes.profile });
    if (error) throw error;
  }
  if (changes.word !== null) {
    const { error } = await client
      .from("profiles")
      .upsert({ user_id: userId, word: changes.word });
    if (error?.code === "23514") return false;
    if (error) throw error;
  }
  return true;
};
