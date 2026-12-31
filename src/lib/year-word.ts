import { confessions } from "./data";
import { fromDayKey } from "./date";
import type { BuiltInConfession, Confession, UserConfession } from "./types";

/*
 * One confession or verse to hold on to for a whole year. It's saved as the year and the
 * confession's id, such as "2027 psalm-65-11", so an edit to their own words shows here too.
 */

export interface YearWord {
  year: number;
  id: string;
}

export const parseWord = (saved: string): YearWord | null => {
  const [, year, id] = /^(\d{4}) (.+)$/.exec(saved) ?? [];
  return id ? { year: Number(year), id } : null;
};

export const formatWord = ({ year, id }: YearWord) => `${year} ${id}`;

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

/** Finds what was chosen, among their own and what comes with the app. */
export const findWord = (
  { id }: YearWord,
  own: UserConfession[],
  verses: BuiltInConfession[]
): Confession | undefined => [...own, ...confessions, ...verses].find((c) => c.id === id);
