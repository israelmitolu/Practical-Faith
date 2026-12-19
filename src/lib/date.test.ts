import { expect, it } from "vitest";
import { dayKey, fromDayKey, weekOf } from "./date";

it("names the local calendar day, not the UTC one", () => {
  expect(dayKey(new Date(2026, 0, 5, 0, 1))).toBe("2026-01-05");
  expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});

it("turns a day back into a date", () => {
  expect(dayKey(fromDayKey("2026-03-01"))).toBe("2026-03-01");
});

it("lists the week from Sunday, across a new year", () => {
  const week = weekOf("2027-01-01").map(dayKey);
  expect(week).toHaveLength(7);
  expect(week[0]).toBe("2026-12-27");
  expect(week[6]).toBe("2027-01-02");
  expect(weekOf("2026-12-27").map(dayKey)).toEqual(week);
});
