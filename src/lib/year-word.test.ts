import { describe, expect, it } from "vitest";
import { getByIds } from "./data";
import type { BuiltInConfession } from "./types";
import verses from "./verses.json";
import { findWord, formatWord, parseWord, SUGGESTED, wordOn } from "./year-word";

const saved = "2027 psalm-65-11";

describe("the word for the year", () => {
  it("reads back what was saved, and ignores anything else", () => {
    expect(parseWord(saved)).toEqual({ year: 2027, id: "psalm-65-11" });
    expect(formatWord(parseWord(saved)!)).toBe(saved);
    for (const bad of ["", "2027", "2027 ", "psalm-65-11", "{oops"]) expect(parseWord(bad)).toBeNull();
  });

  it("can be chosen ahead, and stays until its year is over", () => {
    for (const day of ["2026-12-28", "2027-01-01", "2027-07-01", "2027-12-31"]) {
      expect(wordOn(saved, day)).toMatchObject({ word: { id: "psalm-65-11" }, year: 2027 });
    }
    expect(wordOn(saved, "2028-01-01")).toEqual({ word: null, year: 2028, inSeason: true });
  });

  it("is brought up from late December to the end of January", () => {
    const offered = (day: string) => {
      const { year, inSeason } = wordOn("", day);
      return [year, inSeason];
    };
    expect(offered("2026-12-25")).toEqual([2026, false]);
    expect(offered("2026-12-26")).toEqual([2027, true]);
    expect(offered("2027-01-31")).toEqual([2027, true]);
    expect(offered("2027-02-01")).toEqual([2027, false]);
  });

  it("only suggests what the app has", () => {
    expect(getByIds(SUGGESTED, verses as BuiltInConfession[])).toHaveLength(SUGGESTED.length);
  });

  it("finds their own words as well as scripture", () => {
    const mine = { id: "mine", text: "Overflow", categories: [], createdAt: "" };
    expect(findWord({ year: 2027, id: "mine" }, [mine], [])).toBe(mine);
    expect(findWord({ year: 2027, id: "faith-1" }, [mine], [])?.id).toBe("faith-1");
    expect(findWord({ year: 2027, id: "gone" }, [mine], [])).toBeUndefined();
  });
});
