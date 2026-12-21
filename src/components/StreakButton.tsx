import { useEffect, useRef, useState } from "react";
import { Heart } from "lucide-react";
import { Flame } from "@/components/Flame";
import { StreakWeek } from "@/components/StreakWeek";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useStreak } from "@/hooks/use-streak";
import { MOST_GRACE, streakNote } from "@/lib/streak";
import { cn } from "@/lib/utils";

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** The flame in the header, with the streak's number. Pressing it opens the details. */
export const StreakButton = () => {
  const { streak, today, days: confessed } = useStreak();
  const { current, best, grace, covered, today: done } = streak;
  // It catches, and the number rolls, when today is confessed while it's on screen.
  const before = useRef({ current, done });
  const [caught, setCaught] = useState(false);
  useEffect(() => {
    if (done && !before.current.done) setCaught(true);
    before.current = { current, done };
  }, [current, done]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Streak, ${days(current)}${done ? "" : ", not yet today"}`}
          className="flex h-11 items-center gap-1 rounded-full px-2 font-semibold sm:px-2.5 tabular-nums transition-[background-color,transform] duration-150 hover:bg-accent active:scale-95"
        >
          <Flame key={caught ? "caught" : "waiting"} lit={done} pop={caught} className="h-6 w-6" />
          <span
            key={current}
            className={cn(caught && "count-roll", !done && "text-muted-foreground")}
          >
            {current}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end">
        <div className="flex items-center gap-4">
          <Flame lit={done} alive className="h-14 w-14 shrink-0" />
          <div>
            <p className="font-confession text-3xl leading-none">
              {current > 0 ? `${days(current)}` : best > 0 ? "Welcome back" : "No streak yet"}
            </p>
            <p className="mt-1.5 text-muted-foreground">
              {streakNote(streak, today, new Date().getHours())}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-accent/70 px-3 py-3">
          <StreakWeek today={today} days={confessed} covered={covered} />
        </div>

        {/* Grace comes up once there's some, not before. */}
        {grace > 0 && (
          <div className="mt-5 flex items-start gap-3">
            <span className="flex h-6 shrink-0 items-center gap-0.5 text-heart">
              {Array.from({ length: MOST_GRACE }, (_, i) => (
                <Heart
                  key={i}
                  className={cn("h-5 w-5", i < grace ? "fill-current" : "opacity-35")}
                  aria-hidden="true"
                />
              ))}
            </span>
            <p className="text-sm leading-snug text-muted-foreground">
              <span className="font-medium text-foreground">{days(grace)} of grace saved. </span>
              {grace === 1 ? "It covers" : "Each covers"} a day you miss.
            </p>
          </div>
        )}

        {best > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            Your best: <span className="font-medium text-foreground">{days(best)}</span>
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
};
