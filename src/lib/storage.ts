import type { UserConfession } from "./types";

const CONFESSIONS_KEY = "confessions";
/** Where unreadable data is set aside, so it can still be recovered by hand. */
const UNREADABLE_KEY = "confessions:unreadable";

const NAME_KEY = "userName";

/** The name used in the greeting, or "" when there is none or storage is blocked. */
export const readName = (): string => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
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
