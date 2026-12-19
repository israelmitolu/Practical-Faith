import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Share2 } from "lucide-react";
import Picture from "@/components/Picture";
import { PictureDialog } from "@/components/PictureDialog";
import { TodaysCard } from "@/components/TodaysCard";
import { Button } from "@/components/ui/button";
import { Week } from "@/components/Week";
import { useApp } from "@/hooks/use-app";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { useCopy } from "@/hooks/use-copy";
import { SHOWN, useDeck } from "@/hooks/use-deck";
import { celebrate } from "@/lib/celebrate";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";
import { dayNumber, designFor } from "@/lib/picture/design";
import { cn } from "@/lib/utils";

const DAYS = 7;
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" });
const linkClass =
  "inline-flex h-11 items-center rounded-md font-medium underline underline-offset-4 decoration-input hover:decoration-foreground";

/**
 * Today's words on today's image, with the last few days' under it like a stack of
 * cards. Saying them is marked the way a Bible is, by hand or by the button.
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
  const penRest = useRef<HTMLSpanElement>(null);
  const shareButton = useRef<HTMLButtonElement>(null);
  const handleFinished = useCallback(celebrate, []);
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
                  onMarked={() => setConfessed(today, true)}
                  onFinished={handleFinished}
                  restRef={penRest}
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
              {copied ? <Check /> : <Copy />}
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
          {confessed
            ? "Gloryyy! You've confessed God's word today."
            : // How to mark it only needs saying until they've done it once.
              days.length > 0
              ? "Say it out loud."
              : "Say it out loud, then go over it with the marker."}
        </p>

        <div className="flex max-w-sm items-center justify-between gap-2">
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
              {confessed && (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    className="tick"
                    pathLength="1"
                    d="M3.6 13.4C6 15 7.8 17.2 9.2 20 12 13.6 15.6 8.4 21 4.2"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              I've confessed this
            </Button>
          )}
          <span ref={penRest} className="h-14 w-14 md:h-[4.5rem] md:w-[4.5rem]" />
        </div>

        <Week today={today} days={days} />

        {(!hasReminder || !profile.name) && (
          <div className="-mt-2 flex flex-wrap gap-x-6">
            {!hasReminder && (
              <button type="button" onClick={openReminder} className={linkClass}>
                Set a daily reminder
              </button>
            )}
            {!profile.name && (
              <button type="button" onClick={openProfile} className={linkClass}>
                Add your name
              </button>
            )}
          </div>
        )}
      </div>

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
