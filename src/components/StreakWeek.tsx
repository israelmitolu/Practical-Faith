import { Heart } from "lucide-react";
import { Flame } from "@/components/Flame";
import { dayKey, weekOf } from "@/lib/date";
import { cn } from "@/lib/utils";

const letter = new Intl.DateTimeFormat("en", { weekday: "narrow" });
const name = new Intl.DateTimeFormat("en", { weekday: "long" });

/**
 * This week as a row of flames: lit on the days confessed, a heart where grace covered
 * one, and grey for the rest. `catching` lights today's as it's seen.
 */
export const StreakWeek = ({
  today,
  days,
  covered,
  catching = false,
}: {
  today: string;
  days: string[];
  covered: string[];
  catching?: boolean;
}) => (
  <ol aria-label="This week" className="flex justify-between">
    {weekOf(today).map((date) => {
      const key = dayKey(date);
      const done = days.includes(key);
      const graced = !done && covered.includes(key);
      const ahead = key > today;
      return (
        <li key={key} className="flex w-9 flex-col items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "text-sm font-medium",
              key === today ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {letter.format(date)}
          </span>
          {graced ? (
            <Heart className="h-7 w-7 p-0.5 text-heart" fill="currentColor" aria-hidden="true" />
          ) : (
            <Flame
              lit={done}
              pop={catching && key === today && done}
              className={cn("h-7 w-7", ahead && "opacity-40")}
            />
          )}
          <span className="sr-only">
            {name.format(date)}
            {done ? ", confessed" : graced ? ", covered by grace" : ""}
          </span>
        </li>
      );
    })}
  </ol>
);
