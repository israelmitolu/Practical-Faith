import { describe, expect, it } from "vitest";
import { categories, moodOptions } from "./data";
import { pages } from "./seo";
import verses from "./verses.json";
import type { BuiltInConfession } from "./types";

const list = pages(verses as BuiltInConfession[]);

describe("pages for search engines", () => {
  it("has one for every feeling and topic, each with passages", () => {
    for (const { value } of moodOptions) {
      const page = list.find((p) => p.path === `/explore/feeling/${value}`);
      expect(page?.passages?.length).toBeGreaterThan(20);
    }
    for (const { value } of categories) {
      const page = list.find((p) => p.path === `/explore/${value}`);
      expect(page?.passages?.length).toBeGreaterThan(20);
    }
  });

  it("keeps titles and descriptions short enough to show whole in results", () => {
    for (const page of list) {
      expect(`${page.title} | Practical Faith`.length).toBeLessThanOrEqual(60);
      expect(page.description.length).toBeLessThanOrEqual(160);
    }
  });

  it("gives every page its own address and title", () => {
    expect(new Set(list.map((p) => p.path)).size).toBe(list.length);
    expect(new Set(list.map((p) => p.title)).size).toBe(list.length);
  });
});
