import { DrawnTick } from "@/components/DrawnTick";
import { dayKey } from "@/lib/date";
import { cn, dayClass } from "@/lib/utils";

const letter = new Intl.DateTimeFormat("en", { weekday: "narrow" });
const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

const stateOf = (done: boolean, graced: boolean) =>
  done ? ", confessed" : graced ? ", covered by grace" : "";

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
}) => (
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
