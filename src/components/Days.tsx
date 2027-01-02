import { DrawnTick } from "@/components/DrawnTick";
import { getDailyConfession } from "@/lib/data";
import { dayKey } from "@/lib/date";
import { useDisplay } from "@/lib/display";
import { loopPath, markOf } from "@/lib/doodle";
import { cn, dayClass } from "@/lib/utils";

const letter = new Intl.DateTimeFormat("en", { weekday: "narrow" });
const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

const stateOf = (done: boolean, graced: boolean) =>
  done ? ", confessed" : graced ? ", covered by grace" : "";

const SCRIBBLE = "M4.6 11.6 29.4 7.4 5.8 17.4 31 13.6 6 23.4 30.6 19.8 8.6 29 27 27";

/** The same things said with a pen: scribbled over once confessed, and a loop round the chosen. */
const Drawn = ({ date, done, graced, chosen }: { date: Date; done: boolean; graced: boolean; chosen: boolean }) => (
  <span
    aria-hidden="true"
    className="doodle hand relative isolate flex h-9 w-9 items-center justify-center text-xl leading-none"
    style={markOf(getDailyConfession(date).category)}
  >
    <svg
      viewBox="0 0 36 36"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="absolute inset-0 -z-10 overflow-visible"
    >
      {(done || graced) && (
        <path
          className={done ? "tick" : undefined}
          pathLength="1"
          stroke="var(--mark)"
          strokeWidth={done ? 6.4 : 3.6}
          strokeDasharray={done ? undefined : "0.012 0.018"}
          d={SCRIBBLE}
        />
      )}
      {chosen && <path stroke="currentColor" strokeWidth="1.8" d={loopPath(18, 18, 18.5, date.getDate() + 3)} />}
    </svg>
    {date.getDate()}
  </span>
);

/**
 * Some days in a row, each ticked off once it's confessed. With `onChoose` they're buttons,
 * and the one being shown is outlined.
 */
export const Days = ({
  dates,
  today,
  days,
  covered,
  chosen,
  onChoose,
}: {
  dates: Date[];
  today: string;
  days: string[];
  covered: string[];
  chosen?: string;
  onChoose?: (day: string) => void;
}) => {
  const { doodles } = useDisplay();
  return (
    <ol className="flex">
      {dates.map((date) => {
        const key = dayKey(date);
        const done = days.includes(key);
        const graced = !done && covered.includes(key);
        const inside = (
          <>
            <span
              aria-hidden="true"
              className={cn("text-sm font-medium", key === today ? "text-foreground" : "text-muted-foreground")}
            >
              {letter.format(date)}
            </span>
            {doodles ? (
              <Drawn date={date} done={done} graced={graced} chosen={key === chosen} />
            ) : (
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full font-medium tabular-nums",
                  dayClass(done, graced) || "bg-foreground/[0.06]",
                  key > today && "opacity-50",
                  done && key === today && "pop-in",
                  key === chosen && "outline outline-2 outline-offset-2 outline-foreground"
                )}
              >
                {done ? <DrawnTick className="h-[18px] w-[18px]" /> : date.getDate()}
              </span>
            )}
            <span className="sr-only">
              {long.format(date)}
              {stateOf(done, graced)}
            </span>
          </>
        );
        const shape = "flex w-full max-w-11 flex-col items-center gap-1.5 rounded-xl py-1.5";
        return (
          <li key={key} className="flex min-w-0 flex-1 justify-center" aria-current={key === today ? "date" : undefined}>
            {onChoose ? (
              <button
                type="button"
                aria-pressed={key === chosen}
                onClick={() => onChoose(key)}
                className={shape}
              >
                {inside}
              </button>
            ) : (
              <span className={shape}>{inside}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
};
