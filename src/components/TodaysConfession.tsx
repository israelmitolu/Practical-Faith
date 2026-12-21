import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { BellPlus, ChevronLeft, ChevronRight, Copy, Share2, UserPen } from "lucide-react";
import { DrawnTick } from "@/components/DrawnTick";
import Picture from "@/components/Picture";
import { PictureDialog } from "@/components/PictureDialog";
import { TodaysCard } from "@/components/TodaysCard";
import { Button } from "@/components/ui/button";
import { StreakCelebration } from "@/components/StreakCelebration";
import { Week } from "@/components/Week";
import { useApp } from "@/hooks/use-app";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { useCopy } from "@/hooks/use-copy";
import { SHOWN, useDeck } from "@/hooks/use-deck";
import { celebrate } from "@/lib/celebrate";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";
import { dayNumber, designFor } from "@/lib/picture/design";
import { milestoneOf, streakOf } from "@/lib/streak";
import { cn } from "@/lib/utils";

const DAYS = 7;
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" });
const linkClass =
  "inline-flex h-11 items-center rounded-md font-medium underline underline-offset-4 decoration-input hover:decoration-foreground";

/**
 * Today's words on today's image, with the last few days' under it like a stack of
 * cards. Once they're said, a highlighter goes over them, the way a Bible is marked.
 */
export const TodaysConfession = ({
  today,
  greeting,
}: {
  today: string;
  greeting: ReactNode;
}) => {
  const { days, setConfessed } = useConfessedDays();
  const { profile, openProfile, hasReminder, openReminder } = useApp();
  const confessed = days.includes(today);
  const shareButton = useRef<HTMLButtonElement>(null);
  const streak = useMemo(() => streakOf(days, today), [days, today]);
  const milestone = milestoneOf(streak);
  const [celebrating, setCelebrating] = useState(false);
  // A milestone gets a second handful, from a little further along. Then, once the
  // drawings have mostly landed, what it did for the streak.
  const handleFinished = useCallback(
    (at: { x: number; y: number }) => {
      celebrate(at);
      if (milestone) setTimeout(() => celebrate({ x: at.x - 90, y: at.y + 30 }), 260);
      setTimeout(() => setCelebrating(true), 1100);
    },
    [milestone]
  );
  const [sharing, setSharing] = useState(false);

  const cards = useMemo(() => {
    const date = fromDayKey(today);
    return Array.from({ length: DAYS }, (_, i) => {
      const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - i);
      return {
        label: ["Today", "Yesterday"][i] ?? weekday.format(day),
        confession: getDailyConfession(day),
        design: designFor(dayNumber(day)),
      };
    });
  }, [today]);
  const { index, still, go, card, wasSwiped, handlers } = useDeck(DAYS);
  const [reached, setReached] = useState(index);
  if (index > reached) setReached(index);
  const shown = cards[index];
  const { copied, copy } = useCopy(shown.confession);

  return (
    <section className="grid gap-y-5 md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[1fr_auto_auto_1fr] md:gap-x-12 md:rounded-[2.5rem] md:bg-accent/60 md:p-10 lg:gap-x-16 lg:p-14">
      <div className="md:col-start-1 md:row-start-2">{greeting}</div>

      {/* Room on the right for the cards underneath. */}
      <div className="relative z-10 w-[calc(min(78vw,18.5rem)+2rem)] pr-8 md:col-start-2 md:row-span-4 md:row-start-1 md:w-[calc(min(22rem,36vw,max(16rem,(100dvh-19rem)*0.8))+2rem)]">
        <ul className="relative cursor-grab touch-pan-y select-none active:cursor-grabbing" {...handlers}>
          {cards.slice(0, reached + SHOWN).map(({ label, confession, design }, i) => (
            <li
              key={label}
              ref={card(i)}
              aria-hidden={i !== index}
              onClick={() => !wasSwiped() && setSharing(true)}
              className={cn(
                "origin-right",
                i === 0 ? "relative" : "absolute inset-0",
                !still && "will-change-transform"
              )}
              style={{ zIndex: DAYS - i }}
            >
              {i === 0 ? (
                <TodaysCard
                  confession={confession}
                  design={design}
                  marked={confessed}
                  onFinished={handleFinished}
                  still={still && index === 0}
                />
              ) : (
                <Picture
                  confession={confession}
                  design={design}
                  className="rounded-3xl shadow-lg"
                />
              )}
            </li>
          ))}
        </ul>

        <div className="mt-3 flex items-center">
          <p aria-live="polite" className="font-medium">
            {shown.label}
          </p>
          <div className="ml-1 flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Day after"
              disabled={index === 0}
              onClick={() => go(index - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Day before"
              disabled={index === DAYS - 1}
              onClick={() => go(index + 1)}
              className="-ml-2"
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="-mr-3 ml-auto flex">
            <Button variant="ghost" size="icon" aria-label={copied ? "Copied" : "Copy"} onClick={copy}>
              {copied ? <DrawnTick /> : <Copy />}
            </Button>
            <Button
              ref={shareButton}
              variant="ghost"
              size="icon"
              aria-label="Share"
              onClick={() => setSharing(true)}
            >
              <Share2 />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 md:col-start-1 md:row-start-3 md:mt-5 md:gap-7">
        <p
          role="status"
          className="-rotate-1 text-balance font-hand text-xl leading-[1.2] md:text-[1.75rem]"
        >
          {!confessed
            ? "Say it out loud."
            : milestone
              ? `Gloryyy! ${milestone} days in a row.`
              : streak.earnedToday
                ? "Gloryyy! You've earned a day of grace."
                : "Gloryyy! You've confessed God's word today."}
        </p>

        <div>
          {index > 0 ? (
            <Button size="lg" variant="outline" onClick={() => go(0)}>
              Back to today
            </Button>
          ) : (
            <Button
              size="lg"
              aria-pressed={confessed}
              onClick={() => setConfessed(today, !confessed)}
            >
              {confessed && <DrawnTick />}
              I've confessed this
            </Button>
          )}
        </div>

        <Week today={today} days={days} covered={streak.covered} />

        {(!hasReminder || !profile.name) && (
          <div className="-mt-2 flex flex-wrap gap-x-6">
            {!hasReminder && (
              <button type="button" onClick={openReminder} className={linkClass}>
                <BellPlus className="mr-1.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                Set a daily reminder
              </button>
            )}
            {!profile.name && (
              <button type="button" onClick={openProfile} className={linkClass}>
                <UserPen className="mr-1.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                Add your name
              </button>
            )}
          </div>
        )}
      </div>

      <StreakCelebration
        open={celebrating && confessed}
        onOpenChange={setCelebrating}
        streak={streak}
        today={today}
        days={days}
      />

      <PictureDialog
        open={sharing}
        onOpenChange={setSharing}
        confession={shown.confession}
        design={shown.design}
        returnTo={shareButton}
      />
    </section>
  );
};
