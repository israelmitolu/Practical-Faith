import { describe, expect, it } from "vitest";
import {
  categoryLabels,
  confessions,
  getConfessionsByCategory,
  getConfessionsByMood,
  getDailyConfession,
  moodOptions,
} from "./data";
import type { Category } from "./types";

describe("confession library", () => {
  it("gives every confession a unique id, text and scripture", () => {
    expect(new Set(confessions.map((c) => c.id)).size).toBe(confessions.length);
    for (const confession of confessions) {
      expect(confession.text.trim()).not.toBe("");
      expect(confession.scripture).toMatch(/\d+:\d+/);
    }
  });

  it.each(moodOptions.map((m) => m.value))(
    "has something to say to someone who feels %s",
    (mood) => {
      expect(getConfessionsByMood(mood).length).toBeGreaterThan(0);
    }
  );

  it("has confessions in every category it offers", () => {
    const categories = Object.keys(categoryLabels).filter(
      (c) => c !== "my-confessions"
    ) as Category[];
    for (const category of categories) {
      expect(getConfessionsByCategory(category).length).toBeGreaterThan(0);
    }
  });

  it("marks the daily confession as today's", () => {
    expect(getDailyConfession()).toMatchObject({
      category: "daily",
      isToday: true,
    });
  });
});
