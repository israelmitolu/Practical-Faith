import { expect, it } from "vitest";
import { dayKey, fromDayKey, timeAgo, weekOf } from "./date";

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

it("says how long ago something was", () => {
  const now = new Date(2026, 11, 19, 12);
  const before = (minutes: number) => timeAgo(new Date(now.getTime() - minutes * 60_000), now);
  expect(before(0.5)).toBe("just now");
  expect(before(-5)).toBe("just now");
  expect(before(59)).toBe("59 minutes ago");
  expect(before(60)).toBe("1 hour ago");
  expect(before(26 * 60)).toBe("yesterday");
  expect(before(6 * 24 * 60)).toBe("6 days ago");
  expect(before(15 * 24 * 60)).toBe("2 weeks ago");
  expect(before(800 * 24 * 60)).toBe("2 years ago");
});
