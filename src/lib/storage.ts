import type { UserConfession } from "./types";

const CONFESSIONS_KEY = "confessions";
/** Where unreadable data is set aside, so it can still be recovered by hand. */
const UNREADABLE_KEY = "confessions:unreadable";

/** Small values kept on the device. The first two keys predate this file. */
const SETTINGS = {
  name: "userName",
  avatar: "user_avatar_seed",
  confessedDays: "confessed_days",
  /** Only the latest day. Replaced by confessedDays, and still read once. */
  confessedOn: "confessed_on",
  installDismissed: "install_dismissed",
};

type Setting = keyof typeof SETTINGS;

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
  }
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
    return true;
  } catch {
    return false;
  }
};

const setAside = (raw: string) => {
  try {
    localStorage.setItem(UNREADABLE_KEY, raw);
  } catch {
    // Nothing more we can do if storage is blocked.
  }
};
