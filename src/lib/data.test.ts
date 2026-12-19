import { describe, expect, it } from "vitest";
import {
  categoryLabels,
  confessions,
  getConfessionsByCategory,
  getConfessionsByMood,
  getDailyConfession,
  getVisibleConfessions,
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
});

describe("daily confession", () => {
  it("is the same all day and different the next", () => {
    const morning = getDailyConfession(new Date(2026, 5, 1, 0, 1));
    const night = getDailyConfession(new Date(2026, 5, 1, 23, 59));
    const tomorrow = getDailyConfession(new Date(2026, 5, 2, 0, 1));
    expect(night.id).toBe(morning.id);
    expect(tomorrow.id).not.toBe(morning.id);
    expect(morning.isToday).toBe(true);
  });

  // Fails if the library grows to a size that shares a factor with the step.
  it("goes through the whole library before repeating", () => {
    const ids = confessions.map(
      (_, i) => getDailyConfession(new Date(2026, 0, 1 + i)).id
    );
    expect(new Set(ids).size).toBe(confessions.length);
  });
});

describe("filtering", () => {
  const mine = {
    id: "mine",
    text: "I am whole",
    categories: ["Healing", "Hope"],
    createdAt: "2025-05-01T08:00:00.000Z",
  };

  it("lists personal confessions under their category, old labels included", () => {
    const filter = { mood: null, category: "healing" } as const;
    const ids = getVisibleConfessions(filter, [mine]).map((c) => c.id);
    expect(ids).toEqual(["mine", "healing-1", "healing-2", "healing-3"]);
  });

  it("lists only personal confessions under My Confessions", () => {
    const filter = { mood: null, category: "my-confessions" } as const;
    expect(getVisibleConfessions(filter, [mine])).toEqual([mine]);
  });
});
