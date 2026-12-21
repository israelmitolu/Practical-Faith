import type { CSSProperties } from "react";
import { dayKey, weekOf } from "@/lib/date";
import { getDailyConfession } from "@/lib/data";
import { loopPath } from "@/lib/marker";
import { cn } from "@/lib/utils";

const name = new Intl.DateTimeFormat("en", { weekday: "long" });

const SCRIBBLE = "M4.6 11.6 29.4 7.4 5.8 17.4 31 13.6 6 23.4 30.6 19.8 8.6 29 27 27";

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
          <svg
            viewBox="0 0 36 36"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute inset-0 -z-10 overflow-visible"
            aria-hidden="true"
          >
            {done && (
              <path
                className="scribble"
                pathLength="1"
                stroke="var(--mark)"
                strokeWidth="6.4"
                strokeLinecap="butt"
                strokeLinejoin="bevel"
                d={SCRIBBLE}
              />
            )}
            {graced && (
              <path
                pathLength="1"
                stroke="var(--mark)"
                strokeOpacity="0.75"
                strokeWidth="3.6"
                strokeDasharray="0.012 0.018"
                d={SCRIBBLE}
              />
            )}
            {key === today && (
              <path
                stroke="currentColor"
                strokeWidth="1.8"
                d={loopPath(18, 18, 17, i + 3)}
              />
            )}
          </svg>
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
