import { describe, expect, it } from "vitest";
import { confessions, getDailyConfession } from "./data";
import { designFor, designOn, dayNumber } from "./picture/design";
import { isNewYear } from "./special-days";

const newYear = new Date(2027, 0, 1);

describe("New Year's Day", () => {
  it("has its own words and picture, all day and every year", () => {
    for (const date of [new Date(2027, 0, 1, 0, 1), new Date(2027, 0, 1, 23, 59), new Date(2028, 0, 1)]) {
      expect(getDailyConfession(date).id).toBe("new-year");
      expect(designOn(date).background).toBe("shooting-star");
      expect(isNewYear(date)).toBe(true);
    }
  });

  it("leaves the days around it, and the library, as they were", () => {
    for (const date of [new Date(2026, 11, 31), new Date(2027, 0, 2)]) {
      expect(confessions).toContain(getDailyConfession(date));
      expect(designOn(date)).toEqual(designFor(dayNumber(date)));
    }
    expect(confessions.map((c) => c.id)).not.toContain(getDailyConfession(newYear).id);
  });

  it("is wished for a week", () => {
    expect(isNewYear(new Date(2027, 0, 7, 23, 59))).toBe(true);
    for (const date of [new Date(2026, 11, 31), new Date(2027, 0, 8), new Date(2027, 1, 1)]) {
      expect(isNewYear(date)).toBe(false);
    }
  });
});
