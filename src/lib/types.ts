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

/** What the category picker can select: a real category, or the user's own list. */
export type CategoryFilter = Category | "my-confessions";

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
  isToday?: boolean;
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

export interface MoodOption {
  value: Mood;
  label: string;
  emoji: string;
}
