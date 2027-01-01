import { useMemo, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { DayMark } from "@/components/DayMark";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { useMarks } from "@/hooks/use-marks";
import { useStreak } from "@/hooks/use-streak";
import { addressOf, nameOf } from "@/lib/bible";
import { getDailyConfession } from "@/lib/data";
import { dayKey, fromDayKey, monthOf } from "@/lib/date";
import { highlightsIn, inkOf, notesIn, type Passage } from "@/lib/marks";
import { plain } from "@/lib/rich-text";
import { sourceOf } from "@/lib/types";
import { cn } from "@/lib/utils";

const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const dayOf = (at: string) => {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? "" : dayKey(date);
};

const Passages = ({ title, passages }: { title: string; passages: Passage[] }) =>
  passages.length > 0 && (
    <p>
      {title}{" "}
      {passages.map((passage, i) => (
        <span key={passage.id}>
          {i > 0 && ", "}
          <Link
            to={addressOf(passage.reference)}
            className={cn(
              "rounded-sm underline underline-offset-4",
              passage.colour && !passage.note && "marked no-underline"
            )}
            style={
              passage.colour ? ({ "--mark": inkOf(passage.colour) } as CSSProperties) : undefined
            }
          >
            {nameOf(passage.reference)}
          </Link>
        </span>
      ))}
    </p>
  );

/** A month of days confessed. Choosing one says what was on it. */
export const Calendar = () => {
  const { own } = useApp();
  const { streak, today, days } = useStreak();
  const { marks } = useMarks();
  const [chosen, setChosen] = useState<string | null>(null);
  const [shown, setShown] = useState(today.slice(0, 7));

  const confessed = useMemo(() => new Set(days), [days]);
  const covered = new Set(streak.covered);
  const written = own.confessions.map(({ createdAt }) => dayOf(createdAt ?? ""));
  const highlights = useMemo(() => highlightsIn(marks), [marks]);
  const notes = useMemo(() => notesIn(marks), [marks]);
  // As far back as there's anything to see.
  const first = [...days, ...written, ...marks.map(({ at }) => dayOf(at)), today]
    .filter(Boolean)
    .sort()[0]
    .slice(0, 7);

  const weeks = monthOf(shown);
  const start = fromDayKey(`${shown}-01`);
  const inMonth = days.filter((day) => day.startsWith(shown)).length;
  const turn = (step: 1 | -1) => {
    setShown(dayKey(new Date(start.getFullYear(), start.getMonth() + step, 1)).slice(0, 7));
    setChosen(null);
  };

  const day = chosen ?? (shown === today.slice(0, 7) ? today : null);
  const confession = day ? getDailyConfession(fromDayKey(day)) : null;
  const wrote = written.filter((each) => each === day).length;
  const onDay = ({ at }: Passage) => dayOf(at) === day;

  return (
    <section
      aria-label="Calendar"
      className="rounded-[2rem] bg-surface p-5 shadow-sm ring-1 ring-foreground/5 md:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 aria-live="polite" className="font-confession text-2xl leading-tight md:text-3xl">
            {month.format(start)}
          </h2>
          <p className="text-muted-foreground">
            {inMonth === 1 ? "1 day confessed" : `${inMonth} days confessed`}
          </p>
        </div>
        <div className="-mr-2 flex shrink-0">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Month before"
            disabled={shown <= first}
            onClick={() => turn(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Month after"
            disabled={shown >= today.slice(0, 7)}
            onClick={() => turn(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <table className="mt-4 w-full table-fixed border-collapse text-center">
        <thead>
          <tr>
            {DAYS.map((name) => (
              <th key={name} scope="col" className="pb-1 text-sm font-medium text-muted-foreground">
                <span aria-hidden="true">{name[0]}</span>
                <span className="sr-only">{name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, row) => (
            <tr key={row}>
              {week.map((date, column) => {
                const key = date && dayKey(date);
                if (!key) return <td key={column} />;
                const done = confessed.has(key);
                const graced = !done && covered.has(key);
                return (
                  <td key={key} className="p-0">
                    <button
                      type="button"
                      disabled={key > today}
                      aria-pressed={key === day}
                      aria-current={key === today ? "date" : undefined}
                      aria-label={`${long.format(date)}${
                        done ? ", confessed" : graced ? ", covered by grace" : ""
                      }`}
                      onClick={() => setChosen(key)}
                      className={cn(
                        "mx-auto flex h-11 w-11 max-w-full items-center justify-center rounded-full tabular-nums",
                        key === day && "bg-foreground/[0.08]",
                        key > today
                          ? "text-muted-foreground/60"
                          : !done && !graced && key !== today && "text-muted-foreground"
                      )}
                      style={
                        {
                          "--mark": `var(--mark-${getDailyConfession(date).category})`,
                        } as CSSProperties
                      }
                    >
                      <span className="relative isolate flex h-9 w-9 shrink-0 items-center justify-center">
                        <DayMark
                          done={done}
                          graced={graced}
                          today={key === today}
                          seed={column}
                          drawn={false}
                        />
                        {date.getDate()}
                      </span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {day && confession && (
        <div aria-live="polite" className="mt-5 space-y-2 border-t border-foreground/10 pt-5">
          <p className="font-medium">
            {day === today ? "Today" : long.format(fromDayKey(day))}
            <span className="font-normal text-muted-foreground">
              {confessed.has(day)
                ? ", confessed"
                : covered.has(day)
                  ? ", covered by grace"
                  : day === today
                    ? ", not confessed yet"
                    : ", not confessed"}
            </span>
          </p>
          <p className="text-pretty font-confession text-xl leading-snug">
            {plain(confession.text)}
          </p>
          <p className="text-sm text-muted-foreground">{sourceOf(confession)}</p>
          {wrote > 0 && <p>{wrote === 1 ? "Wrote a confession" : `Wrote ${wrote} confessions`}</p>}
          <Passages title="Highlighted" passages={highlights.filter(onDay)} />
          <Passages title="Noted" passages={notes.filter(onDay)} />
        </div>
      )}
    </section>
  );
};
