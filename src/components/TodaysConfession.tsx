import { useCallback, useRef } from "react";
import { MarkedPassage } from "@/components/MarkedPassage";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { Week } from "@/components/Week";
import { useApp } from "@/hooks/use-app";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { celebrate } from "@/lib/celebrate";
import type { BuiltInConfession } from "@/lib/types";

/**
 * Today's words, large enough to read aloud from a phone on a table, with a margin
 * beside them. Saying them is marked the way a Bible is, by hand or by the button.
 */
export const TodaysConfession = ({
  today,
  confession,
}: {
  today: string;
  confession: BuiltInConfession;
}) => {
  const { days, setConfessed } = useConfessedDays();
  const { hasReminder, openReminder } = useApp();
  const confessed = days.includes(today);
  const penRest = useRef<HTMLSpanElement>(null);
  const handleFinished = useCallback(celebrate, []);

  return (
    <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <MarkedPassage
          text={confession.text}
          marked={confessed}
          onMarkedByHand={() => setConfessed(today, true)}
          onFinished={handleFinished}
          restRef={penRest}
          className="text-pretty font-confession text-[clamp(2rem,1.1rem+3.6vw,3.5rem)] leading-[1.32]"
        />
        <div className="mt-4 flex items-center gap-3">
          <p className="text-lg text-muted-foreground">{confession.scripture}</p>
          <div className="-mr-3 ml-auto flex shrink-0 lg:m-0">
            <ShareActions confession={confession} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-7 lg:border-l lg:border-input/50 lg:pl-8">
        <p
          role="status"
          className="-rotate-1 text-balance font-hand text-2xl leading-[1.2] md:text-[1.75rem]"
        >
          {confessed
            ? "Gloryyy! You've confessed God's word today."
            : // How to mark it only needs saying until they've done it once.
              days.length > 0
              ? "Say it out loud."
              : "Say it out loud, and mark the words as you go."}
        </p>

        <div className="flex items-center justify-between gap-2">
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
          <span ref={penRest} className="h-14 w-14 md:h-[4.5rem] md:w-[4.5rem]" />
        </div>

        <Week today={today} days={days} />

        {!hasReminder && (
          <button
            type="button"
            onClick={openReminder}
            className="-mt-3 inline-flex h-11 items-center self-start rounded-md font-medium underline underline-offset-4 decoration-input hover:decoration-foreground"
          >
            Set a daily reminder
          </button>
        )}
      </div>
    </div>
  );
};
