import { categoriesOf, confessions } from "./data";
import { fromDayKey } from "./date";
import type { BuiltInConfession, Confession, UserConfession } from "./types";

/*
 * What someone is holding on to for a whole year: a theme in their own words, a scripture or
 * confession to stand on, or both. It's saved as the year, the confession's id and the theme,
 * such as "2027 isaiah-43-1-2 The Becoming", with "-" for no confession. Only the id is kept,
 * so an edit to their own words shows here too.
 */

export interface YearWord {
  year: number;
  /** "" when there isn't one. */
  theme: string;
  /** What's under it, or "". */
  id: string;
}

export const LONGEST_THEME = 60;
/** Where it is on the home page, for scrolling to. */
export const YEAR_WORD_ID = "year-word";
const NONE = "-";

export const parseWord = (saved: string): YearWord | null => {
  const [, year, id, theme = ""] = /^(\d{4}) (\S+)(?: (.+))?$/.exec(saved) ?? [];
  if (!id || (id === NONE && !theme)) return null;
  return { year: Number(year), theme, id: id === NONE ? "" : id };
};

/** "" if there's nothing to save. */
export const formatWord = ({ year, theme, id }: YearWord) => {
  const tidy = theme.replace(/\s+/g, " ").trim();
  // By whole characters, so that an emoji isn't cut in half.
  const words = [...tidy].slice(0, LONGEST_THEME).join("").trim();
  return words || id ? `${year} ${id || NONE} ${words}`.trim() : "";
};

/** From this day of December, people are looking to the next year. */
const LOOKING_AHEAD = 26;

/**
 * What to show on a day: the word for this year, or for the next if that's chosen already.
 * Without one, `year` is the year to choose for. `inSeason` is when to bring it up.
 */
export const wordOn = (saved: string, today: string) => {
  const date = fromDayKey(today);
  const [thisYear, month] = [date.getFullYear(), date.getMonth()];
  const word = parseWord(saved);
  if (word && word.year >= thisYear) return { word, year: word.year, inSeason: false };
  const ahead = month === 11 && date.getDate() >= LOOKING_AHEAD;
  return { word: null, year: thisYear + (ahead ? 1 : 0), inSeason: ahead || month === 0 };
};

/** Good ones to start a year with, for anyone who doesn't have one in mind. */
export const SUGGESTED = [
  "psalm-65-11",
  "philippians-3-13-14",
  "2-corinthians-5-17",
  "ephesians-3-20-21",
  "joshua-1-9",
  "proverbs-3-5-6",
  "psalm-90-17",
  "lamentations-3-22-24",
];

/** The theme as something that can go on an image, in the colour of what's under it. */
export const themeAsConfession = (theme: string, support?: Confession): UserConfession => ({
  id: theme,
  text: theme,
  categories: support ? categoriesOf(support).map((c) => c.value) : [],
  createdAt: "",
});

/** Finds the confession that was chosen, among their own and what comes with the app. */
export const findWord = (
  { id }: Pick<YearWord, "id">,
  own: UserConfession[],
  verses: BuiltInConfession[]
): Confession | undefined => [...own, ...confessions, ...verses].find((c) => c.id === id);
