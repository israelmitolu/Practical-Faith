import { askGoogle, canAskGoogle, googleAnswer } from "./google";
import {
  clearSaved,
  isSavedIntact,
  putAway,
  readSaved,
  readSynced,
  subscribeToSaved,
  takeOut,
  writeSaved,
  writeSynced,
} from "./storage";
import { SESSION_KEY, SUPABASE_KEY, SUPABASE_URL } from "./sync/config";
import { merge } from "./sync/merge";

/*
 * Accounts are optional. The app always reads and writes this device first; when
 * someone is signed in, this file keeps the device and their account the same.
 */

export interface Account {
  /** Null when signed out. */
  email: string | null;
  /** Where the latest changes are. Only means something when signed in. */
  sync: "saved" | "saving" | "waiting";
}

let account: Account = { email: null, sync: "saved" };
let userId: string | null = null;
let firstName = "";
const listeners = new Set<() => void>();

const update = (change: Partial<Account>) => {
  account = { ...account, ...change };
  listeners.forEach((listener) => listener());
};

export const getAccount = () => account;
export const subscribeToAccount = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

type Cloud = typeof import("./sync/cloud");
let cloud: Promise<Cloud> | null = null;

const loadCloud = () =>
  (cloud ??= import("./sync/cloud").then(
    (loaded) => {
      loaded.client.auth.onAuthStateChange((_event, session) => {
        // Supabase holds a lock while it calls this, so carry on afterwards.
        setTimeout(() => follow(session?.user ?? null));
      });
      return loaded;
    },
    (error) => {
      cloud = null; // Offline, perhaps. Try again next time.
      throw error;
    }
  ));

interface User {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}

/** What to call someone, going by their Google account. "" if it doesn't say. */
export const firstNameOf = ({ user_metadata: about }: User) => {
  const given = about?.given_name;
  if (typeof given === "string" && given.trim()) return given.trim();
  const full = about?.full_name ?? about?.name;
  return typeof full === "string" ? full.trim().split(/\s+/)[0] : "";
};

const nameOf = (user: User) => user.email || "your account";

/** Whoever this device remembers as signed in, even while it's offline. */
const rememberedUser = (): User | null => {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    return typeof session?.user?.id === "string" ? session.user : null;
  } catch {
    return null;
  }
};

const follow = (user: User | null) => {
  if (!user) {
    // Offline, an old session can't be renewed yet. That isn't signing out.
    if (rememberedUser()) return;
    userId = null;
    update({ email: null });
    return;
  }
  if (user.id === userId) return;
  try {
    moveIn(user.id);
  } catch {
    // Storage is full. Two people's things must not mix, so don't sync.
    update({ email: nameOf(user), sync: "waiting" });
    return;
  }
  userId = user.id;
  firstName = firstNameOf(user);
  update({ email: nameOf(user) });
  void sync();
};

/** Makes sure what's on the device belongs to whoever just signed in. */
const moveIn = (id: string) => {
  const synced = readSynced();
  if (synced && synced.userId !== id) {
    putAway(synced);
    clearSaved();
    writeSynced(null);
  }
  const away = takeOut(id);
  if (away) {
    writeSaved(merge(readSaved(), null, away.saved).result);
    writeSynced(away.synced);
    away.forget();
  }
};

/**
 * The signed-in person's connection. Null when nobody is signed in. Someone remembered from
 * last time counts: what's asked waits until their session is ready.
 */
export const getClient = async () =>
  account.email ? (await loadCloud()).client : null;

const syncedListeners = new Set<() => void>();
/** Calls back each time the account has everything that's on the device. */
export const subscribeToSynced = (listener: () => void) => {
  syncedListeners.add(listener);
  return () => void syncedListeners.delete(listener);
};

/** Whether the account had a place for everything at the last sync. */
let keptAll = true;
let running: Promise<boolean> | null = null;
let applying = false;

/** Brings the device and the account together. Resolves to whether it worked. */
export const sync = (): Promise<boolean> => {
  running ??= syncOnce().finally(() => {
    running = null;
  });
  return running;
};

const syncOnce = async () => {
  const id = userId;
  if (!id) return false;
  if (!navigator.onLine) {
    update({ sync: "waiting" });
    return false;
  }
  update({ sync: "saving" });
  try {
    const { pull, push } = await loadCloud();
    // One tab at a time.
    const work = async () => {
      const remote = await pull();
      if (userId !== id) return;

      // From reading the device to writing it, nothing waits, so nobody's typing
      // can slip in between.
      const local = readSaved();
      const synced = readSynced();
      const last = synced?.userId === id && isSavedIntact(synced.saved) ? synced.saved : null;
      // Signing in here for the first time: no need to ask for a name Google gave us.
      const isNew = synced?.userId !== id;
      const mine = isNew ? { ...local, name: local.name || firstName } : local;
      const { result, changes } = merge(mine, last, remote);
      if (JSON.stringify(result) !== JSON.stringify(local)) {
        applying = true;
        try {
          writeSaved(result);
        } finally {
          applying = false;
        }
      }
      const keptWord = (await push(id, changes)) && remote.word !== undefined;
      // An account that can't keep the word or marks yet doesn't have them. Saying it did
      // would look like a deletion once it can.
      const both = {
        ...result,
        word: keptWord ? result.word : last?.word,
        marks: remote.marks ? result.marks : last?.marks,
      };
      keptAll = (keptWord || !result.word) && (!!remote.marks || !result.marks?.length);
      if (userId === id) writeSynced({ userId: id, saved: both });
    };
    await (navigator.locks ? navigator.locks.request("sync", work) : work());
    update({ sync: "saved" });
    syncedListeners.forEach((listener) => listener());
    return true;
  } catch {
    update({ sync: "waiting" });
    return false;
  }
};

let timer: ReturnType<typeof setTimeout> | undefined;
export const syncSoon = (delay = 1200) => {
  if (!userId) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    timer = undefined;
    // A sync already under way may have read the device before this change.
    await running;
    void sync();
  }, delay);
};

/**
 * Picks up a session from last time, or one that Google just sent back. `onReturn`
 * hears whether that worked.
 */
export const startAccount = (onReturn: (signedIn: boolean) => void) => {
  subscribeToSaved(() => {
    if (!applying) syncSoon();
  });
  window.addEventListener("online", () => syncSoon(0));
  document.addEventListener("visibilitychange", () => {
    // Leaving with changes unsent, or coming back to what another device did.
    if (document.visibilityState === "visible" || timer) syncSoon(0);
  });

  // Signed in from another tab.
  window.addEventListener("storage", (e) => {
    if (e.key === SESSION_KEY && e.newValue) void loadCloud().catch(() => {});
  });

  const params = new URLSearchParams(location.search);
  const answer = googleAnswer;
  if (answer === "failed") {
    onReturn(false);
  } else if (answer) {
    void loadCloud()
      .then(({ client }) => client.auth.signInWithIdToken({ provider: "google", ...answer }))
      .then(({ error }) => onReturn(!error))
      .catch(() => onReturn(false));
  } else if (params.has("error_description")) {
    history.replaceState(history.state, "", location.pathname);
    onReturn(false);
  } else if (params.has("code")) {
    void loadCloud()
      .then(({ client }) => client.auth.initialize())
      .then(({ error }) => {
        history.replaceState(history.state, "", location.pathname);
        onReturn(!error);
      })
      .catch(() => onReturn(false));
  }

  const user = rememberedUser();
  if (!user) return;
  update({ email: nameOf(user), sync: "waiting" });
  const load = () =>
    loadCloud().catch(() => {
      window.addEventListener("online", () => void load(), { once: true });
    });
  void load();
};

export interface SignInOptions {
  google: boolean;
  email: boolean;
}

/** What is switched on in the Supabase dashboard. Asked once, when it's needed. */
let options: Promise<SignInOptions> | null = null;
export const getSignInOptions = () =>
  (options ??= fetch(`${SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: SUPABASE_KEY },
  })
    .then((response) => {
      if (!response.ok) throw new Error("Sign-in is unavailable");
      return response.json();
    })
    .then(({ external }) => ({
      google: external?.google === true,
      email: external?.email === true,
    }))
    .catch((error) => {
      options = null;
      throw error;
    }));

/** Leaves for Google. They come back to the home page, signed in. */
export const signInWithGoogle = async () => {
  if (canAskGoogle()) return askGoogle();
  const { client } = await loadCloud();
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${location.origin}/` },
  });
  if (error) throw error;
};

export const PASSWORD_LENGTH = 8;

export const signInWithPassword = async (email: string, password: string) => {
  const { client } = await loadCloud();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
};

/** Resolves to whether they still have to enter the code they've been sent. */
export const createAccount = async (email: string, password: string) => {
  const { client } = await loadCloud();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${location.origin}/` },
  });
  if (error) throw error;
  // How Supabase says the address is taken. It sends nothing, so they'd wait for ever.
  if (data.user?.identities?.length === 0) throw { code: "user_already_exists" };
  return !data.session;
};

/** Sends another code to someone who's creating an account. */
export const resendCode = async (email: string) => {
  const { client } = await loadCloud();
  const { error } = await client.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${location.origin}/` },
  });
  if (error) throw error;
};

/** Sends a code to someone who's forgotten their password, or never had one. */
export const sendCode = async (email: string) => {
  const { client } = await loadCloud();
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${location.origin}/`, shouldCreateUser: false },
  });
  if (error) throw error;
};

/** For whoever is signed in. */
export const setPassword = async (password: string) => {
  const { client } = await loadCloud();
  const { error } = await client.auth.updateUser({ password });
  // It's what they wanted.
  if (error && error.code !== "same_password") throw error;
};

export const signInWithCode = async (email: string, token: string) => {
  const { client } = await loadCloud();
  const { error } = await client.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
};

const endSession = async () => {
  const { client } = await loadCloud();
  const { error } = await client.auth.signOut({ scope: "local" });
  // Supabase keeps the session when it can't be reached. Leaving still means leaving.
  if (error) localStorage.removeItem(SESSION_KEY);
  follow(null);
};

/**
 * Signs out and takes their things off this device, which may be shared. If the
 * latest changes couldn't reach the account they stay here. Resolves to whether
 * the device was cleared.
 */
export const signOut = async () => {
  clearTimeout(timer);
  timer = undefined;
  await running;
  // Some may have nowhere to go but this device.
  const safe = (await sync()) && keptAll;
  await endSession();
  if (safe) {
    clearSaved();
    writeSynced(null);
  }
  return safe;
};

/** Deletes the account and what is in it. What's on this device stays. */
export const deleteAccount = async () => {
  clearTimeout(timer);
  timer = undefined;
  await running;
  const { client } = await loadCloud();
  const { error } = await client.rpc("delete_account");
  if (error) throw error;
  await endSession();
  writeSynced(null);
};

/** Turns an error from signing in into something worth reading. */
export const explain = (error: unknown) => {
  const { code, name } = (error ?? {}) as { code?: string; name?: string };
  if (!navigator.onLine || name === "AuthRetryableFetchError") {
    return "Couldn't connect. Check your internet and try again.";
  }
  switch (code) {
    case "otp_expired":
      return "That code is wrong or has expired. Check it, or send another.";
    case "invalid_credentials":
      return "That email and password don't match. Check them, or choose Forgot password.";
    case "user_already_exists":
    case "email_exists":
      return "There's already an account with that email. Sign in instead, or choose Forgot password.";
    case "otp_disabled":
    case "user_not_found":
      return "There's no account with that email yet.";
    case "weak_password":
      return "That password is too easy to guess. Try a longer one.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "That's a lot of tries. Wait a few minutes and try again.";
    case "email_address_invalid":
    case "validation_failed":
      return "That email address doesn't look right.";
    default:
      return "Something went wrong. Please try again.";
  }
};
