import { namesVersion } from "./versions";

export type Category =
  | "faith"
  | "peace"
  | "healing"
  | "protection"
  | "prosperity"
  | "wisdom"
  | "strength"
  | "identity"
  | "daily";

export type Mood =
  | "joyful"
  | "peaceful"
  | "anxious"
  | "fearful"
  | "sad"
  | "hopeful"
  | "grateful"
  | "discouraged"
  | "overwhelmed";

/** A confession that ships with the app. Always backed by scripture. */
export interface BuiltInConfession {
  id: string;
  text: string;
  scripture: string;
  category: Category;
  moods: Mood[];
}

/** A confession someone wrote themselves. Stored on their device. */
export interface UserConfession {
  id: string;
  text: string;
  categories: string[];
  createdAt: string;
}

export type Confession = BuiltInConfession | UserConfession;

export const isBuiltIn = (
  confession: Confession
): confession is BuiltInConfession => "scripture" in confession;

/** Whether it's scripture word for word. The app's own confessions only draw on it. */
export const isVerse = (confession: Confession) =>
  isBuiltIn(confession) && namesVersion(confession.scripture);

/** Where it's from, without passing off a confession as the verse itself. */
export const sourceOf = (confession: BuiltInConfession) =>
  isVerse(confession) ? confession.scripture : `Confession from ${confession.scripture}`;

export interface CategoryOption {
  value: Category;
  label: string;
}

export interface MoodOption {
  value: Mood;
  label: string;
}
