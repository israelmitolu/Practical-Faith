import { fromDayKey } from "@/lib/date";
import { getDailyConfession } from "@/lib/data";
import { seedFrom } from "@/lib/seed";
import type { Category } from "@/lib/types";

/** How far along each plant is, from 0 (a sprout) to 1 (in bloom). */
export type Growth = Record<string, number>;

export interface Plot {
  /** The day it was planted, or "wild-3" for the third place along. */
  key: string;
  seed: number;
  /** The colour of that day's confession. Wild ones are white. */
  colour: Category | null;
}

/** Distance between plants, in pixels. */
const SPACING = 36;

export const roomFor = (width: number) => Math.max(3, Math.floor(width / SPACING));

const shareFactor = (a: number, b: number): boolean =>
  b === 0 ? a > 1 : shareFactor(b, a % b);

/**
 * What grows where, from left to right. Every confessed day has a flower, until there
 * are more days than room and the newest take over the oldest places. A day keeps its
 * place as more are added, and wild flowers fill in the rest.
 */
export const arrange = (days: string[], room: number): Plot[] => {
  // Stepping through the places, rather than going in order, scatters the colours.
  let step = Math.max(1, Math.round(room * 0.38));
  while (shareFactor(room, step)) step += 1;

  const plots = Array.from({ length: room }, (_, place): Plot => {
    const key = `wild-${place}`;
    return { key, seed: seedFrom(key) + place, colour: null };
  });
  days.forEach((day, i) => {
    plots[(i * step + Math.floor(room / 2)) % room] = {
      key: day,
      seed: seedFrom(day),
      colour: getDailyConfession(fromDayKey(day)).category,
    };
  });
  return plots;
};

/** Reads saved growth. Anything unreadable is a sprout again, which water fixes. */
export const parseGrowth = (raw: string): Growth => {
  try {
    const saved: unknown = JSON.parse(raw || "{}");
    if (typeof saved !== "object" || saved === null) return {};
    return Object.fromEntries(
      Object.entries(saved)
        .filter((entry): entry is [string, number] => Number.isFinite(entry[1]))
        .map(([key, value]) => [key, Math.min(1, Math.max(0, value))])
    );
  } catch {
    return {};
  }
};

/** Where a flower that hasn't had today's water rests: a bud, closed for the night. */
export const THIRSTY = 0.55;

/**
 * The flowers close each night, and open again when they're watered the next day.
 * Nothing goes back further than a bud, and a sprout stays the sprout it was.
 */
export const thirsty = (growth: Growth, wateredOn: string, today: string): Growth =>
  wateredOn === today
    ? growth
    : Object.fromEntries(
        Object.entries(growth).map(([key, value]) => [key, Math.min(value, THIRSTY)])
      );

/** How many days it's been since the garden had water. One that never had any isn't counted. */
export const daysWithout = (wateredOn: string, today: string) =>
  wateredOn
    ? Math.max(0, Math.round((fromDayKey(today).getTime() - fromDayKey(wateredOn).getTime()) / 86_400_000))
    : 0;

/**
 * How dried out it is, from 0 to 1. Yesterday's water still does. After that it dries a little
 * more each day, but nothing dies: the next water brings all of it back.
 */
export const drynessOf = (days: number) => Math.min(1, Math.max(0, (days - 1) / 4));
/** How many days without water it takes for these to turn up. */
export const SNAIL = 3;
export const TUMBLEWEED = 4;
