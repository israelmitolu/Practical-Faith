import { dayKey, fromDayKey } from "./date";

/*
 * A streak is worked out from the days someone confessed, and nothing else, so it
 * comes out the same on every device their days are synced to.
 *
 * It's meant to encourage, not to punish. Today only counts once it's confessed, but
 * it can't break the streak while it's still today. Every week in a row earns a day of
 * grace, which covers a day that's missed. Only a missed day without grace to cover it
 * ends a streak, and the best one is kept.
 */

/** This many days confessed in a row earns a day of grace. */
export const EARN_EVERY = 7;
/** The most days of grace that can be saved up. */
export const MOST_GRACE = 2;
/** Streaks worth celebrating when they're reached. */
export const MILESTONES = [
  3, 7, 14, 21, 30, 40, 50, 75, 100, 150, 200, 250, 300, 365, 500, 730, 1000,
];

export interface Streak {
  /** Days confessed in a row, with today counted once it's confessed. */
  current: number;
  /** The longest there has been, this one included. */
  best: number;
  /** Days of grace saved up. */
  grace: number;
  /** Days of this streak that grace covered, oldest first. */
  covered: string[];
  /** Whether today is confessed. */
  today: boolean;
  /** Confessing today earned a day of grace. */
  earnedToday: boolean;
  /** Days confessed until the next day of grace, when there's room for one. */
  toGrace: number;
}

const nextDay = (key: string) => {
  const date = fromDayKey(key);
  return dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
};

export const streakOf = (days: string[], today: string): Streak => {
  const confessed = new Set(days);
  // A day ahead of this one could only come from a clock or time zone that's off.
  const first = [...confessed].filter((day) => day <= today).sort()[0];
  let current = 0;
  let best = 0;
  let grace = 0;
  let sinceEarned = 0;
  let covered: string[] = [];
  let earnedToday = false;

  for (let day = first; day && day <= today; day = nextDay(day)) {
    if (confessed.has(day)) {
      current += 1;
      sinceEarned += 1;
      if (sinceEarned === EARN_EVERY) {
        sinceEarned = 0;
        if (grace < MOST_GRACE) {
          grace += 1;
          earnedToday = day === today;
        }
      }
      best = Math.max(best, current);
    } else if (day === today) {
      // There's still time.
    } else if (current > 0 && grace > 0) {
      grace -= 1;
      covered.push(day);
    } else {
      current = 0;
      sinceEarned = 0;
      grace = 0;
      covered = [];
    }
  }

  return {
    current,
    best,
    grace,
    covered,
    today: confessed.has(today),
    earnedToday,
    toGrace: EARN_EVERY - sinceEarned,
  };
};

/** The milestone confessing today reached, if it reached one. */
export const milestoneOf = ({ current, today }: Streak) =>
  today && MILESTONES.includes(current) ? current : null;

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" });
const daysOf = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** When it's this late, today is worth a nudge. */
const EVENING = 18;

/** The day grace last covered, if it was recent enough to still be news. */
const justCovered = (covered: string[], today: string) => {
  const last = covered[covered.length - 1];
  if (!last) return null;
  const gap = (fromDayKey(today).getTime() - fromDayKey(last).getTime()) / 86_400_000;
  return Math.round(gap) <= 2 ? last : null;
};

/** The one most useful thing to say about a streak right now. */
export const streakNote = (streak: Streak, today: string, hour: number) => {
  const { current, best, grace, covered, today: done, toGrace, earnedToday } = streak;
  const graced = justCovered(covered, today);
  if (graced) return `Grace covered ${weekday.format(fromDayKey(graced))}.`;
  if (current === 0) {
    return best > 0
      ? `Today starts a new one. Your best is ${daysOf(best)}.`
      : "Confess today to light it.";
  }
  if (!done) {
    return hour >= EVENING
      ? `Still time today to make it ${current + 1}.`
      : `Confess today to make it ${current + 1}.`;
  }
  if (earnedToday) return "You've earned a day of grace.";
  if (grace < MOST_GRACE) return `${daysOf(toGrace)} more to a day of grace.`;
  return `Come back tomorrow to make it ${current + 1}.`;
};
