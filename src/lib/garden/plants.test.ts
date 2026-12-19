import { describe, expect, it } from "vitest";
import { getDailyConfession } from "@/lib/data";
import { dayKey } from "@/lib/date";
import { arrange, parseGrowth, roomFor } from "./plants";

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
