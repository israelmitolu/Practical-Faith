import { describe, expect, it } from "vitest";
import { confessions, getDailyConfession } from "./data";
import { designFor, designOn, dayNumber } from "./picture/design";
import { specialDay } from "./special-days";

const newYear = new Date(2027, 0, 1);

describe("New Year's Day", () => {
  it("has its own words, picture and greeting, all day and every year", () => {
    for (const date of [new Date(2027, 0, 1, 0, 1), new Date(2027, 0, 1, 23, 59), new Date(2028, 0, 1)]) {
      expect(getDailyConfession(date).id).toBe("new-year");
      expect(designOn(date).background).toBe("shooting-star");
      expect(specialDay(date)?.greeting).toBe("Happy New Year");
    }
  });

  it("leaves the days around it, and the library, as they were", () => {
    for (const date of [new Date(2026, 11, 31), new Date(2027, 0, 2)]) {
      expect(confessions).toContain(getDailyConfession(date));
      expect(designOn(date)).toEqual(designFor(dayNumber(date)));
    }
    expect(confessions.map((c) => c.id)).not.toContain(getDailyConfession(newYear).id);
  });
});
