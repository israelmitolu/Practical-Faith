import { getAccount, getClient } from "./account";
import { SUPABASE_KEY, SUPABASE_URL } from "./sync/config";

/* Asking the database for things, and keeping the answers where components can follow. */

type Args = Record<string, unknown>;

/** The project hasn't had the migration for this. Not worth telling anyone about. */
export class NotSetUp extends Error {}

const check = (error: { code?: string; message: string } | null) => {
  if (!error) return;
  if (error.code === "PGRST202") throw new NotSetUp();
  throw error;
};

/** Calls the database as whoever is signed in. */
export const call = async <T>(name: string, args: Args = {}): Promise<T> => {
  const client = await getClient();
  if (!client) throw new Error("signed_out");
  const { data, error } = await client.rpc(name, args);
  check(error);
  return data as T;
};

/** Asks for something anyone can read, or sends something anyone can send, signed in or not. */
export const read = async <T>(name: string, args: Args = {}): Promise<T> => {
  if (getAccount().email) return call<T>(name, args);
  // Without an account there's no need to download the Supabase client.
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  // A function that returns nothing answers with no body at all.
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) check(body);
  return body;
};

/** A value that components can follow. */
export const store = <T extends object>(initial: T) => {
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

/**
 * Giving and taking back hearts. It shows at once, and is undone if it doesn't work.
 * `send` resolves to how many there are now.
 */
export const makeHearting = ({
  send,
  show,
  settle,
}: {
  send: (id: string, hearted: boolean) => Promise<number>;
  show: (id: string, hearted: boolean) => void;
  settle: (id: string, hearted: boolean, hearts: number) => void;
}) => {
  /** What they want for each one that's being sent. */
  const wanted = new Map<string, boolean>();

  return async (id: string, before: boolean) => {
    const isSending = wanted.has(id);
    wanted.set(id, !before);
    show(id, !before);
    // A change of mind goes out after the one that's on its way.
    if (isSending) return;
    let saved = before;
    try {
      while (wanted.get(id) !== saved) {
        const hearted = !saved;
        const hearts = await send(id, hearted);
        saved = hearted;
        if (wanted.get(id) === saved) settle(id, hearted, hearts);
      }
    } catch (error) {
      show(id, saved);
      throw error;
    } finally {
      wanted.delete(id);
    }
  };
};
