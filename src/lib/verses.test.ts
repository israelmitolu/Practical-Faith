import { describe, expect, it } from "vitest";
import { categories, confessions, getByIds, getByMood, moodOptions, searchConfessions } from "./data";
import type { BuiltInConfession } from "./types";
import file from "./verses.json";

const verses = file as BuiltInConfession[];

describe("the verses", () => {
  it("are each there once, and say where they're from", () => {
    const ids = [...verses, ...confessions].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { scripture } of verses) {
      expect(scripture).toMatch(/^(\d )?[A-Z][A-Za-z ]+ \d+:\d+(-\d+)? BSB$/);
    }
  });

  it("are whole sentences, without a psalm's title or a stray quotation mark", () => {
    for (const { text, scripture } of verses) {
      expect(text, scripture).toMatch(/^[“‘]*\p{Lu}/u);
      expect(text, scripture).toMatch(/[.!?][”’]*$/);
      expect(text, scripture).not.toMatch(/Selah|choirmaster|— |^Of David/);
      expect(text.split("“").length, scripture).toBe(text.split("”").length);
    }
  });

  it("give every category plenty, and every mood something", () => {
    for (const { value } of categories) {
      expect(verses.filter((v) => v.category === value).length).toBeGreaterThanOrEqual(40);
    }
    const moods = moodOptions.map(({ value }) => value);
    for (const verse of verses) {
      expect(verse.moods.length).toBeGreaterThan(0);
      for (const mood of verse.moods) expect(moods).toContain(mood);
    }
  });

  it("take turns by category when someone picks a mood", () => {
    const found = getByMood("hopeful", verses).filter(({ scripture }) => scripture.endsWith("BSB"));
    expect(new Set(found.slice(0, 6).map(({ category }) => category)).size).toBe(6);
  });

  it("have ids the database takes, and can be listed by them", () => {
    for (const { id } of [...verses, ...confessions]) expect(id).toMatch(/^[a-z0-9-]{1,40}$/);
    const ids = ["psalm-23-4", "gone-1-1", "faith-1"];
    expect(getByIds(ids, verses).map(({ id }) => id)).toEqual(["psalm-23-4", "faith-1"]);
  });

  it("can be found by reference or by their words", () => {
    const ids = (query: string) => searchConfessions(query, [], verses).map(({ id }) => id);
    expect(ids("john 14:27")).toContain("john-14-27");
    expect(ids("mustard seed")).toContain("matthew-17-20");
  });
});
