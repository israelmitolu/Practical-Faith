import type { BuiltInConfession } from "./types";

/*
 * Days of the year that get something of their own. Their confessions stay out of the
 * library in data.ts, since the daily rotation depends on how many are in it.
 */

export interface SpecialDay {
  /** Said under the date. */
  note?: string;
  confession?: BuiltInConfession;
  /** The id of a picture in picture/pictures.ts. */
  picture?: string;
}

/** By month and day, such as "01-01". They come round every year. */
const specialDays: Record<string, SpecialDay> = {
  "01-01": {
    confession: {
      id: "new-year",
      text: "The Lord crowns my year with His goodness. I am a new creation; the old has passed away and the new has come.",
      scripture: "Psalm 65:11, 2 Corinthians 5:17",
      category: "daily",
      moods: ["hopeful", "grateful", "joyful"],
    },
    picture: "shooting-star",
  },
  "12-31": {
    note: "The last day of the year. Thank God for how far He's brought you.",
  },
};

/** The first week, when people are still saying it. */
export const isNewYear = (date: Date) => date.getMonth() === 0 && date.getDate() <= 7;

/** What a day has of its own, in the reader's own time zone. */
export const specialDay = (date: Date): SpecialDay | undefined => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return specialDays[`${month}-${day}`];
};
