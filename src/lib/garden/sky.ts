/** What's over the garden, which goes by the clock where someone is. */
export type Phase = "dawn" | "day" | "dusk" | "night";

export interface Sky {
  phase: Phase;
  /** How far across the sky the sun is, or the moon at night, from 0 to 1. */
  along: number;
  /** The real moon: 0 is new, 0.5 is full, and it's new again at 1. */
  moon: number;
}

/** When each begins, in hours. The sun is up until night, and then the moon is. */
const DAWN = 5.5;
const DAY = 7.5;
const DUSK = 17.25;
const NIGHT = 19.25;

const MONTH = 29.530588853;
/** A new moon to count from. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const moonAt = (date: Date) => {
  const months = (date.getTime() - NEW_MOON) / 86_400_000 / MONTH;
  return months - Math.floor(months);
};

export const skyAt = (date = new Date()): Sky => {
  const hour = date.getHours() + date.getMinutes() / 60;
  const phase =
    hour < DAWN || hour >= NIGHT ? "night" : hour < DAY ? "dawn" : hour < DUSK ? "day" : "dusk";
  const along =
    phase === "night"
      ? ((hour - NIGHT + 24) % 24) / (24 - NIGHT + DAWN)
      : (hour - DAWN) / (NIGHT - DAWN);
  return { phase, along, moon: moonAt(date) };
};
