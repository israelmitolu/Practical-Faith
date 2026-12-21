import { useRef, useState } from "react";
import { Heart } from "lucide-react";
import { fromDayKey } from "@/lib/date";
import { EARN_EVERY, MOST_GRACE, type Streak } from "@/lib/streak";
import { cn } from "@/lib/utils";

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" });
const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** When it's this late, today is worth a nudge. */
const EVENING = 18;

/** The day grace last covered, if it was recent enough to still be news. */
const justCovered = (covered: string[], today: string) => {
  const last = covered[covered.length - 1];
  if (!last) return null;
  const gap = (fromDayKey(today).getTime() - fromDayKey(last).getTime()) / 86_400_000;
  return Math.round(gap) <= 2 ? last : null;
};

/** What to say under the count. One thing, the most useful. */
const aside = (streak: Streak, today: string, hour: number) => {
  const { current, best, grace, covered, today: done, toGrace } = streak;
  const graced = justCovered(covered, today);
  if (graced) return `Grace covered ${weekday.format(fromDayKey(graced))}.`;
  if (current === 0) return best > 0 ? `Today starts a new one. Your best is ${days(best)}.` : null;
  if (!done) {
    return hour >= EVENING
      ? `Still time today to make it ${current + 1}.`
      : `Today makes ${current + 1}.`;
  }
  if (streak.earnedToday) return "You've earned a day of grace.";
  if (grace < MOST_GRACE) return `${days(toGrace)} more to a day of grace.`;
  if (best > current) return `Your best is ${days(best)}.`;
  return current >= 3 ? "Your longest yet." : null;
};

/**
 * How many days in a row, and what would keep it going. Pressing it says how streaks
 * and grace work.
 */
export const StreakLine = ({ streak, today }: { streak: Streak; today: string }) => {
  const [open, setOpen] = useState(false);
  // The number only rolls when it changes while someone's looking.
  const first = useRef(streak.current);
  const { current, best, grace } = streak;

  const title =
    current > 0 ? null : best > 0 ? "Welcome back" : "Start a streak today";
  const note = aside(streak, today, new Date().getHours());

  return (
    <div className="max-w-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="group -my-1 flex min-h-11 w-full flex-col items-start justify-center rounded-md py-1 text-left"
      >
        <span className="flex items-center gap-2 font-medium">
          {title ?? (
            <span>
              <span
                key={current}
                className={cn("tabular-nums", current !== first.current && "count-roll")}
              >
                {current}
              </span>{" "}
              {current === 1 ? "day" : "days"} in a row
            </span>
          )}
          {current > 0 && grace > 0 && (
            <span className="flex gap-0.5 text-heart" title="Days of grace saved">
              {Array.from({ length: grace }, (_, i) => (
                <Heart key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ))}
              <span className="sr-only">
                , {grace === 1 ? "1 day" : `${grace} days`} of grace saved
              </span>
            </span>
          )}
        </span>
        {note && <span className="text-sm text-muted-foreground">{note}</span>}
      </button>
      {open && (
        <p className="mt-2 -rotate-1 font-hand text-lg leading-snug duration-200 animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
          Confess each day to keep it going. Every {EARN_EVERY} days in a row earns a day
          of grace, which covers a day you miss. You can save up {MOST_GRACE}.
        </p>
      )}
    </div>
  );
};
