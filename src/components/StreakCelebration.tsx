import { Flower2, Smartphone } from "lucide-react";
import { Flame } from "@/components/Flame";
import { Days } from "@/components/Days";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useApp } from "@/hooks/use-app";
import { useInstall } from "@/hooks/use-install";
import { useYearWord } from "@/hooks/use-year-word";
import { weekOf } from "@/lib/date";
import { prefersReducedMotion } from "@/lib/motion";
import { milestoneOf, type Streak } from "@/lib/streak";

/** What confessing today did to the streak, in a word. */
const headline = (streak: Streak) => {
  const milestone = milestoneOf(streak);
  if (milestone) return `Glory to God. ${milestone} days in a row.`;
  if (streak.earnedToday) return "You've earned a day of grace.";
  if (streak.current === 1) return streak.best > 1 ? "A fresh start." : "Day one.";
  return "Your streak is growing.";
};

const sub = (streak: Streak) =>
  streak.earnedToday
    ? "It covers a day you miss."
    : `Come back tomorrow to make it ${streak.current + 1}.`;

/**
 * Someone coming back day after day is who the home screen is for, so this is where
 * it's offered, quietly, under Continue.
 */
const KeepClose = ({ onOffer }: { onOffer: () => void }) => {
  const { can, offer } = useInstall();
  if (!can) return null;
  return (
    <Button
      variant="ghost"
      className="-mt-3 text-muted-foreground"
      onClick={() => {
        onOffer();
        offer();
      }}
    >
      <Smartphone />
      Keep it on your home screen
    </Button>
  );
};

/**
 * What to do next. Around the new year, someone without a word for it is offered one. It's
 * further down the home page than many people go. One thing is asked at a time.
 */
const Next = ({ streak, onDone }: { streak: Streak; onDone: () => void }) => {
  const { openYearWord } = useApp();
  const { year, inSeason } = useYearWord();
  if (!inSeason) {
    return (
      <>
        <Button size="lg" className="w-full" onClick={onDone}>
          Continue
        </Button>
        {streak.current >= 2 && <KeepClose onOffer={onDone} />}
      </>
    );
  }
  return (
    <>
      <Button
        size="lg"
        className="w-full"
        onClick={() => {
          onDone();
          openYearWord();
        }}
      >
        Choose my word for {year}
      </Button>
      <Button variant="ghost" className="-mt-3 text-muted-foreground" onClick={onDone}>
        Continue
      </Button>
    </>
  );
};

/** Shown once today's confession is in, the way a streak is celebrated. */
export const StreakCelebration = ({
  open,
  onOpenChange,
  streak,
  today,
  days,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  streak: Streak;
  today: string;
  days: string[];
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="justify-items-center text-center sm:max-w-sm">
      <Flame lit catching sparks className="mt-4 h-24 w-24" />
      <div className="-mt-2">
        <p className="text-7xl font-semibold leading-none tracking-[-0.04em] tabular-nums">
          <span key={streak.current} className="count-roll [animation-delay:250ms]">
            {streak.current}
          </span>
        </p>
        <p className="mt-2 text-muted-foreground">
          {streak.current === 1 ? "day in a row" : "days in a row"}
        </p>
      </div>
      <div>
        <DialogTitle className="text-xl md:text-xl">
          {headline(streak)}
        </DialogTitle>
        <DialogDescription className="mt-1">{sub(streak)}</DialogDescription>
      </div>
      <div className="w-full">
        <Days dates={weekOf(today)} today={today} days={days} covered={streak.covered} />
      </div>
      <button
        type="button"
        onClick={() => {
          onOpenChange(false);
          // Once the dialog has let go of the page.
          setTimeout(() => {
            document
              .getElementById("garden")
              ?.scrollIntoView({ block: "end", behavior: prefersReducedMotion() ? "auto" : "smooth" });
          }, 250);
        }}
        className="link -my-2 inline-flex min-h-11 items-center gap-2 font-medium"
      >
        <Flower2 className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        Water today’s flower
      </button>
      <Next streak={streak} onDone={() => onOpenChange(false)} />
    </DialogContent>
  </Dialog>
);
