import type { CSSProperties } from "react";
import { DayMark } from "@/components/DayMark";
import { dayKey, weekOf } from "@/lib/date";
import { getDailyConfession } from "@/lib/data";
import { cn } from "@/lib/utils";

const name = new Intl.DateTimeFormat("en", { weekday: "long" });

/**
 * This week, with a scribble on each day someone confessed, in that day's colour, and
 * a lighter, dotted one on a day that grace covered.
 */
export const Week = ({
  today,
  days,
  covered = [],
}: {
  today: string;
  days: string[];
  covered?: string[];
}) => (
  <ol aria-label="Your week" className="flex max-w-sm justify-between">
    {weekOf(today).map((date, i) => {
      const key = dayKey(date);
      const done = days.includes(key);
      const graced = !done && covered.includes(key);
      const label = name.format(date);
      return (
        <li
          key={key}
          aria-current={key === today ? "date" : undefined}
          className={cn(
            "relative isolate flex h-9 w-9 items-center justify-center font-hand text-lg leading-none",
            !done && !graced && key !== today && "text-muted-foreground"
          )}
          style={
            {
              "--mark": `var(--mark-${getDailyConfession(date).category})`,
            } as CSSProperties
          }
        >
          <DayMark done={done} graced={graced} today={key === today} seed={i} />
          <span aria-hidden="true">{label[0]}</span>
          <span className="sr-only">
            {label}
            {done && ", confessed"}
            {graced && ", covered by grace"}
          </span>
        </li>
      );
    })}
  </ol>
);
