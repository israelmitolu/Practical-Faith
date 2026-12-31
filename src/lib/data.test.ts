import { describe, expect, it } from "vitest";
import {
  categories,
  confessions,
  countIn,
  getByCategory,
  getByMood,
  getDailyConfession,
  moodOptions,
  searchConfessions,
} from "./data";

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
      expect(getByMood(mood, []).length).toBeGreaterThan(0);
    }
  );

  it("has confessions in every category it offers", () => {
    for (const { value } of categories) {
      expect(getByCategory(value, [], []).scripture.length).toBeGreaterThan(0);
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
  });

  // Fails if the library grows to a size that shares a factor with the step. Starts
  // after New Year's Day, which has a confession of its own.
  it("goes through the whole library before repeating", () => {
    const ids = confessions.map(
      (_, i) => getDailyConfession(new Date(2026, 0, 2 + i)).id
    );
    expect(new Set(ids).size).toBe(confessions.length);
  });
});

describe("browsing", () => {
  const mine = {
    id: "mine",
    text: "I am whole",
    categories: ["Healing", "Hope"],
    createdAt: "2025-05-01T08:00:00.000Z",
  };
  const ids = (list: { id: string }[]) => list.map((c) => c.id);

  it("lists personal confessions under their category, old labels included", () => {
    const { own, scripture } = getByCategory("healing", [mine], []);
    expect(ids(own)).toEqual(["mine"]);
    expect(ids(scripture)).toEqual(["healing-1", "healing-2", "healing-3"]);
  });

  it("counts their own public posts once", () => {
    expect(countIn("healing", [mine], []).all).toBe(4);
    expect(countIn("healing", [mine], [], { posts: 5, mine: 1 })).toEqual({
      own: 1,
      scripture: 3,
      posts: 5,
      all: 8,
    });
  });

  it("finds confessions by scripture, ignoring case", () => {
    expect(ids(searchConfessions("psalm 91", [], []))).toEqual(["protection-3"]);
  });

  it("matches every word in any order, and typed or curly apostrophes", () => {
    expect(ids(searchConfessions("masterpiece god’s", [], []))).toEqual([
      "identity-2",
    ]);
    expect(searchConfessions("masterpiece zebra", [], [])).toEqual([]);
  });

  it("searches personal confessions too", () => {
    expect(ids(searchConfessions("whole hope", [mine], []))).toEqual(["mine"]);
  });

  it("finds nothing for an empty search", () => {
    expect(searchConfessions("   ", [mine], [])).toEqual([]);
  });
});
