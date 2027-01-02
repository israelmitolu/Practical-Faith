import { byTime, isVerseMark, type VerseMark } from "./marks";
import type { Saved } from "./sync/merge";
import type { UserConfession } from "./types";

const CONFESSIONS_KEY = "confessions";
/** What they've highlighted and noted in their Bible. */
const MARKS_KEY = "bible_marks";
/** Where unreadable data is set aside, so it can still be recovered by hand. */
const UNREADABLE_KEY = "confessions:unreadable";

/** Small values kept on the device. The first two keys predate this file. */
const SETTINGS = {
  name: "userName",
  avatar: "user_avatar_seed",
  /** How much each flower has been watered. Kept on this device only. */
  garden: "garden",
  /** The day the garden was last watered. The flowers are thirsty again the next. */
  gardenWatered: "garden_watered",
  confessedDays: "confessed_days",
  /** Only the latest day. Replaced by confessedDays, and still read once. */
  confessedOn: "confessed_on",
  installDismissed: "install_dismissed",
  /** The time last chosen for the daily reminder, such as "07:00". */
  reminder: "reminder",
  /** Confessions to make public or private as soon as the account can be reached. */
  posting: "posting",
  /** When the latest note about their posts that they've read was written. */
  notesRead: "notes_read",
  /** The verses they've hearted, for reading offline. The account has the real list. */
  hearted: "hearted",
  /** Their word for the year, such as "2027 psalm-65-11". */
  word: "year_word",
  /** The chapter of the Bible they last read, such as "john-3". Kept on this device only. */
  reading: "reading",
  /** The version of the Bible they read, such as "kjv". Kept on this device only. */
  version: "bible_version",
  /** How a page of the Bible is set. See display.ts. Kept on this device only. */
  page: "bible_page",
  /** The app's letters and their size. index.html reads both. Kept on this device only. */
  font: "font",
  textSize: "text_size",
  /** "on" for handwriting and drawn faces. index.html reads it too. Kept on this device only. */
  doodles: "doodles",
  /** The build that was open last, so that a newer one can say so. */
  build: "build",
};

type Setting = keyof typeof SETTINGS;

/** The keys that hold what someone saved, and so follow them to their account. */
const PERSONAL: string[] = [
  CONFESSIONS_KEY,
  MARKS_KEY,
  SETTINGS.confessedDays,
  SETTINGS.name,
  SETTINGS.avatar,
  SETTINGS.word,
];

const listeners = new Set<() => void>();

/** Calls back whenever saved data changes, here, in another tab or through sync. */
export const subscribeToSaved = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const saved = (key: string | null) => {
  if (key === null || PERSONAL.includes(key)) listeners.forEach((l) => l());
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => saved(e.key));
}

/** A saved value, or "" when there is none or storage is blocked. */
export const readSetting = (setting: Setting): string => {
  try {
    return localStorage.getItem(SETTINGS[setting]) ?? "";
  } catch {
    return "";
  }
};

export const writeSetting = (setting: Setting, value: string) => {
  try {
    localStorage.setItem(SETTINGS[setting], value);
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
    return;
  }
  saved(SETTINGS[setting]);
};

const isDay = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Every day the daily confession was said, oldest first. */
export const readConfessedDays = (): string[] => {
  let saved: unknown = [];
  try {
    saved = JSON.parse(readSetting("confessedDays") || "[]");
  } catch {
    // Unreadable: start again. Nothing someone wrote is lost.
  }
  const days = [
    ...(Array.isArray(saved) ? saved : []),
    readSetting("confessedOn"),
  ].filter(isDay);
  return [...new Set(days)].sort();
};

export const writeConfessedDays = (days: string[]) => {
  writeSetting("confessedDays", JSON.stringify(days));
  writeSetting("confessedOn", "");
};

const isUserConfession = (value: unknown): value is UserConfession => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.text === "string" &&
    Array.isArray(item.categories) &&
    item.categories.every((c) => typeof c === "string")
  );
};

/** Reads saved confessions. Never throws: bad data must not stop the app opening. */
export const readConfessions = (): UserConfession[] => {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CONFESSIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Not a list");
    const valid = parsed.filter(isUserConfession);
    if (valid.length < parsed.length) setAside(raw);
    return valid;
  } catch {
    if (raw) setAside(raw);
    return [];
  }
};

/** Returns false when the browser refuses to save (storage full or blocked). */
export const writeConfessions = (confessions: UserConfession[]): boolean => {
  try {
    localStorage.setItem(CONFESSIONS_KEY, JSON.stringify(confessions));
  } catch {
    return false;
  }
  saved(CONFESSIONS_KEY);
  return true;
};

/** Never throws, like readConfessions. */
export const readMarks = (): VerseMark[] => {
  try {
    const marks: unknown = JSON.parse(localStorage.getItem(MARKS_KEY) ?? "[]");
    return Array.isArray(marks) ? marks.filter(isVerseMark).sort(byTime) : [];
  } catch {
    return [];
  }
};

/** Returns false when the browser refuses to save. */
export const writeMarks = (marks: VerseMark[]): boolean => {
  try {
    localStorage.setItem(MARKS_KEY, JSON.stringify(marks));
  } catch {
    return false;
  }
  saved(MARKS_KEY);
  return true;
};

const setAside = (raw: string) => {
  try {
    localStorage.setItem(UNREADABLE_KEY, raw);
  } catch {
    // Nothing more we can do if storage is blocked.
  }
};

/** Everything on this device that belongs in someone's account. */
export const readSaved = (): Saved => ({
  confessions: readConfessions(),
  days: readConfessedDays(),
  name: readSetting("name"),
  avatar: readSetting("avatar"),
  word: readSetting("word"),
  marks: readMarks(),
});

/** Throws if the browser refuses, so that sync never mistakes it for a deletion. */
export const writeSaved = ({ confessions, days, name, avatar, word = "", marks = [] }: Saved) => {
  if (!writeConfessions(confessions) || !writeMarks(marks)) {
    throw new Error("Storage is full or blocked");
  }
  writeConfessedDays(days);
  writeSetting("name", name);
  writeSetting("avatar", avatar);
  writeSetting("word", word);
  if (readConfessedDays().length !== days.length) {
    throw new Error("Storage is full or blocked");
  }
};

/** Takes someone's things off this device. The avatar is replaced when next read. */
export const clearSaved = () => {
  try {
    [
      ...PERSONAL,
      SETTINGS.confessedOn,
      SETTINGS.garden,
      SETTINGS.gardenWatered,
      SETTINGS.posting,
      SETTINGS.notesRead,
      SETTINGS.hearted,
    ].forEach((key) => localStorage.removeItem(key));
  } catch {
    return;
  }
  saved(null);
};

const SYNCED_KEY = "synced";

/** What this device and an account both held after the last sync, and whose it was. */
export interface Synced {
  userId: string;
  saved: Saved;
}

const parse = <T>(raw: string | null): T | null => {
  try {
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

export const readSynced = () => parse<Synced>(localStorage.getItem(SYNCED_KEY));

export const writeSynced = (synced: Synced | null) => {
  if (synced) localStorage.setItem(SYNCED_KEY, JSON.stringify(synced));
  else localStorage.removeItem(SYNCED_KEY);
};

/**
 * Whether the saved lists are there and readable. If not, what is missing was lost,
 * not deleted, and the account's copy has to survive. A list that was empty at the last
 * sync may never have been written.
 */
export const isSavedIntact = (last: Saved) => {
  const read = (key: string, wasEmpty: boolean) => {
    const raw = localStorage.getItem(key);
    return raw === null && wasEmpty ? [] : parse<unknown>(raw);
  };
  const confessions = read(CONFESSIONS_KEY, last.confessions.length === 0);
  const days = read(SETTINGS.confessedDays, last.days.length === 0);
  const marks = read(MARKS_KEY, !last.marks?.length);
  return (
    Array.isArray(confessions) &&
    confessions.every(isUserConfession) &&
    Array.isArray(days) &&
    Array.isArray(marks) &&
    marks.every(isVerseMark)
  );
};

/**
 * Someone else signed in on this device before the last person's things were saved
 * to their account. They are put away here until that person signs in again.
 */
export const putAway = ({ userId }: Synced) => {
  localStorage.setItem(
    `put_away:${userId}`,
    JSON.stringify({ saved: readSaved(), synced: readSynced() })
  );
};

export const takeOut = (userId: string) => {
  const key = `put_away:${userId}`;
  const found = parse<{ saved: Saved; synced: Synced }>(localStorage.getItem(key));
  return found && { ...found, forget: () => localStorage.removeItem(key) };
};
