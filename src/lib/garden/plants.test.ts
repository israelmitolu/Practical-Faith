import { describe, expect, it } from "vitest";
import { getDailyConfession } from "@/lib/data";
import { dayKey } from "@/lib/date";
import { arrange, daysWithout, drynessOf, parseGrowth, roomFor, THIRSTY, thirsty } from "./plants";

const daysFrom = (count: number) =>
  Array.from({ length: count }, (_, i) => dayKey(new Date(2026, 0, 1 + i)));

describe("arrange", () => {
  it("gives every confessed day a flower in that day's colour", () => {
    const days = daysFrom(5);
    const plots = arrange(days, 8);
    expect(plots).toHaveLength(8);
    for (const day of days) {
      const [year, month, date] = day.split("-").map(Number);
      expect(plots.find((p) => p.key === day)?.colour).toBe(
        getDailyConfession(new Date(year, month - 1, date)).category
      );
    }
    expect(plots.filter((p) => p.colour === null)).toHaveLength(3);
  });

  it("keeps the newest days when there's no more room", () => {
    for (let room = roomFor(0); room <= 30; room++) {
      const keys = arrange(daysFrom(100), room).map((p) => p.key);
      expect(keys.sort()).toEqual(daysFrom(100).slice(-room));
    }
  });

  it("doesn't move a flower when another is planted", () => {
    const before = arrange(daysFrom(4), 9);
    const after = arrange(daysFrom(5), 9);
    expect(after.filter((plot, i) => plot.key !== before[i].key)).toHaveLength(1);
  });
});

describe("parseGrowth", () => {
  it("survives anything", () => {
    for (const raw of ["", "{oops", "null", "[]", "4"]) {
      expect(parseGrowth(raw)).toEqual({});
    }
    expect(parseGrowth('{"a":0.5,"b":7,"c":-1,"d":"x","e":null}')).toEqual({
      a: 0.5,
      b: 1,
      c: 0,
    });
  });
});

describe("thirsty", () => {
  const growth = { a: 1, b: 0.3, c: 0.8 };

  it("leaves the garden alone on the day it was watered", () => {
    expect(thirsty(growth, "2026-12-21", "2026-12-21")).toBe(growth);
  });

  it("closes flowers to buds on a new day, and never sets a sprout back", () => {
    for (const wateredOn of ["2026-12-20", "2026-11-02", ""]) {
      expect(thirsty(growth, wateredOn, "2026-12-21")).toEqual({
        a: THIRSTY,
        b: 0.3,
        c: THIRSTY,
      });
    }
  });
});

describe("a garden nobody has watered", () => {
  it("counts the days since the last water, across a month and a new year", () => {
    expect(daysWithout("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysWithout("2027-01-02", "2027-01-02")).toBe(0);
    // A clock that was put back, and a garden that's new.
    expect(daysWithout("2027-01-05", "2027-01-02")).toBe(0);
    expect(daysWithout("", "2027-01-02")).toBe(0);
  });

  it("is fine the next day, then dries a little more each day", () => {
    const week = [0, 1, 2, 3, 4, 5, 6, 400].map(drynessOf);
    expect(week).toEqual([0, 0, 0.25, 0.5, 0.75, 1, 1, 1]);
  });
});
