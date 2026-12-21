import { describe, expect, it } from "vitest";
import { dayKey } from "./date";
import { milestoneOf, MOST_GRACE, streakNote, streakOf } from "./streak";

/** Day keys from 1 March 2026, by how many days after it. */
const on = (...offsets: number[]) =>
  offsets.map((n) => dayKey(new Date(2026, 2, 1 + n)));
const run = (from: number, to: number) =>
  on(...Array.from({ length: to - from + 1 }, (_, i) => from + i));

describe("streakOf", () => {
  it("is nothing before the first confession", () => {
    expect(streakOf([], on(0)[0])).toMatchObject({ current: 0, best: 0, today: false });
  });

  it("counts days in a row, and today once it's confessed", () => {
    expect(streakOf(run(0, 4), on(4)[0])).toMatchObject({ current: 5, today: true });
  });

  it("isn't broken by today, while it's still today", () => {
    expect(streakOf(run(0, 4), on(5)[0])).toMatchObject({ current: 5, today: false });
  });

  it("ends with a missed day when there's no grace", () => {
    expect(streakOf(run(0, 4), on(6)[0])).toMatchObject({ current: 0, best: 5 });
    expect(streakOf([...run(0, 4), ...on(6)], on(6)[0])).toMatchObject({
      current: 1,
      best: 5,
    });
  });

  it("earns a day of grace each week, and spends it on a missed day", () => {
    const week = run(0, 6);
    expect(streakOf(week, on(6)[0])).toMatchObject({ grace: 1, earnedToday: true });
    expect(streakOf(week, on(7)[0])).toMatchObject({ grace: 1, earnedToday: false });

    // Day 7 is missed, and grace covers it.
    const after = streakOf([...week, ...on(8)], on(8)[0]);
    expect(after).toMatchObject({ current: 8, grace: 0, covered: on(7) });
  });

  it("saves up only so much grace", () => {
    const month = streakOf(run(0, 29), on(29)[0]);
    expect(month.grace).toBe(MOST_GRACE);
    expect(month.earnedToday).toBe(false);
  });

  it("forgets grace when a streak ends", () => {
    const days = [...run(0, 6), ...run(10, 11)];
    // Days 7 and 8 are missed: one is covered and the other ends it.
    expect(streakOf(days, on(11)[0])).toMatchObject({ current: 2, grace: 0, covered: [] });
  });

  it("ignores days that haven't happened yet", () => {
    expect(streakOf(on(0, 1, 9), on(1)[0])).toMatchObject({ current: 2 });
  });

  it("crosses months and clock changes", () => {
    // British clocks went forward on 29 March 2026.
    expect(streakOf(run(20, 40), on(40)[0]).current).toBe(21);
  });
});

describe("milestoneOf", () => {
  it("is the milestone reached by confessing today", () => {
    expect(milestoneOf(streakOf(run(0, 6), on(6)[0]))).toBe(7);
    expect(milestoneOf(streakOf(run(0, 5), on(5)[0]))).toBeNull();
    expect(milestoneOf(streakOf(run(0, 6), on(7)[0]))).toBeNull();
  });
});

describe("streakNote", () => {
  const today = on(5)[0];

  it("says what today would do", () => {
    const streak = streakOf(run(0, 4), today);
    expect(streakNote(streak, today, 9)).toBe("Confess today to make it 6.");
    expect(streakNote(streak, today, 20)).toBe("Still time today to make it 6.");
  });

  it("welcomes people back, and starts new ones", () => {
    expect(streakNote(streakOf(run(0, 2), on(9)[0]), on(9)[0], 9)).toBe(
      "Today starts a new one. Your best is 3 days."
    );
    expect(streakNote(streakOf([], today), today, 9)).toBe("Confess today to light it.");
  });

  it("doesn't bring up grace before there's any", () => {
    const streak = streakOf(run(0, 2), on(2)[0]);
    expect(streakNote(streak, on(2)[0], 9)).toBe("Come back tomorrow to make it 4.");
  });

  it("says when grace covered a day", () => {
    const days = [...run(0, 6), ...on(8)];
    expect(streakNote(streakOf(days, on(8)[0]), on(8)[0], 9)).toMatch(/^Grace covered \w+day\.$/);
  });
});
