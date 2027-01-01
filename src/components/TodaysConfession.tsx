import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { BellPlus, Copy, Share2, UserPen } from "lucide-react";
import { Days } from "@/components/Days";
import { DrawnTick } from "@/components/DrawnTick";
import { PictureDialog } from "@/components/PictureDialog";
import { StreakCelebration } from "@/components/StreakCelebration";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { useCopy } from "@/hooks/use-copy";
import { celebrate, middleOf } from "@/lib/celebrate";
import { getDailyConfession } from "@/lib/data";
import { dayKey, fromDayKey } from "@/lib/date";
import { prefersReducedMotion } from "@/lib/motion";
import { designOn } from "@/lib/picture/design";
import { findPicture, pictureUrl } from "@/lib/picture/pictures";
import { milestoneOf, streakOf } from "@/lib/streak";
import { cn } from "@/lib/utils";

const DAYS = 7;
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** How long it takes for all the words to light up, and for each to follow the last. */
const SPOKEN = 1900;
const paceOf = (words: number) => Math.min(110, SPOKEN / words);

const sizeOf = (text: string) =>
  text.length < 90
    ? "[--words:32px] md:[--words:44px]"
    : text.length < 150
      ? "[--words:27px] md:[--words:34px]"
      : "[--words:23px] md:[--words:28px]";

/** They're large already, so they only grow a little with the rest of the text. */
const GROWN = "text-[length:calc(var(--words)*min(var(--text-size,1),1.2)*var(--fit-words,1))]";

/** A day's words. Once they're said, they light up one by one. */
const Words = ({ text, lighting }: { text: string; lighting: boolean }) => {
  const words = text.split(" ");
  return (
    <p
      className={cn(
        "arrive text-balance font-scripture leading-[1.36] [--nth:2] tracking-[-0.008em] md:leading-[1.34]",
        sizeOf(text),
        GROWN,
        lighting && "spoken"
      )}
      style={{ "--pace": `${paceOf(words.length)}ms` } as CSSProperties}
    >
      {lighting
        ? words.map((word, i) => (
            <span key={i} style={{ "--word": i } as CSSProperties}>
              {word}
              {i < words.length - 1 && " "}
            </span>
          ))
        : text}
    </p>
  );
};

/**
 * Today's words on today's picture, to read out loud, with the last week's beside them. On a
 * phone it's the whole screen, and what can be done with it is laid over it.
 */
export const TodaysConfession = ({
  today,
  greeting,
  note,
}: {
  today: string;
  greeting: string;
  note?: ReactNode;
}) => {
  const { days, setConfessed } = useConfessedDays();
  const { profile, openProfile, hasReminder, openReminder } = useApp();
  const confessed = days.includes(today);
  const streak = useMemo(() => streakOf(days, today), [days, today]);
  const shareButton = useRef<HTMLButtonElement>(null);
  const [sharing, setSharing] = useState(false);
  const [lighting, setLighting] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  /** Today first, and back from there. */
  const cards = useMemo(() => {
    const date = fromDayKey(today);
    return Array.from({ length: DAYS }, (_, i) => {
      const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - i);
      return { day, key: dayKey(day), confession: getDailyConfession(day), design: designOn(day) };
    });
  }, [today]);
  const [index, setIndex] = useState(0);
  const shown = cards[index];
  const { copied, copy } = useCopy(shown.confession);

  const row = useRef<HTMLUListElement>(null);
  const goTo = (to: number) => {
    const list = row.current;
    // Earlier days are to the left, so it scrolls below zero.
    list?.scrollTo({
      left: -to * list.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  // What it did for the streak comes once the words have all lit up.
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const handleConfess = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    clearTimeout(timer.current);
    setConfessed(today, !confessed);
    setLighting(!confessed);
    if (confessed) return setCelebrating(false);
    celebrate(middleOf(currentTarget), !!milestoneOf(streakOf([...days, today].sort(), today)));
    timer.current = window.setTimeout(
      () => setCelebrating(true),
      prefersReducedMotion() ? 300 : SPOKEN + 500
    );
  };

  return (
    <section className="relative -mx-5 -mt-[--header] grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto_auto] md:mx-0 md:mt-4 md:grid-cols-2 md:grid-rows-[1fr_auto_auto_auto_1fr] md:gap-x-12 lg:gap-x-20">
      <ul
        ref={row}
        aria-label="The last seven days"
        onScroll={({ currentTarget: { scrollLeft, clientWidth } }) =>
          setIndex(Math.min(DAYS - 1, Math.round(Math.abs(scrollLeft) / clientWidth)))
        }
        className="col-start-1 row-span-3 row-start-1 flex min-h-[max(576px,min(100svh,928px))] snap-x snap-mandatory flex-row-reverse overflow-x-auto overscroll-x-contain rounded-b-[2rem] bg-[#15201b] text-white [scrollbar-width:none] md:col-start-2 md:row-span-5 md:min-h-[min(calc(100svh-112px),736px)] md:rounded-[2rem] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map(({ key, confession, design }, i) => (
          <li
            key={key}
            aria-hidden={i !== index}
            className="relative isolate flex w-full shrink-0 snap-center snap-always flex-col items-center justify-center overflow-hidden px-7 pb-[calc(var(--tabs)+80px)] pt-[calc(var(--header)+5.25rem)] text-center md:px-12 md:pb-24 md:pt-16"
          >
            <img
              src={pictureUrl(design.background, 1080)}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              className="hero-picture absolute inset-0 -z-20 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 -z-10 bg-black"
              style={{ opacity: (findPicture(design.background)?.shade ?? 0.45) + 0.06 }}
            />
            {/* A little more behind the bar at the top, and the buttons. */}
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.3),transparent_22%,transparent_68%,rgb(0_0_0/0.35))]" />
            <Words text={confession.text} lighting={i === 0 && lighting} />
            <p className="arrive mt-5 font-medium text-white/90 [--nth:3]">{confession.scripture}</p>
          </li>
        ))}
      </ul>

      <div className="arrive z-10 col-start-1 row-start-1 px-7 pt-[calc(var(--header)+16px)] text-center max-md:pointer-events-none max-md:text-white md:row-start-2 md:p-0 md:text-left">
        <h1 className="text-balance text-xl font-semibold leading-snug tracking-[-0.012em] md:text-5xl md:leading-[1.08] md:tracking-[-0.022em] lg:text-[3.5rem]">
          {greeting}
        </h1>
        <p aria-live="polite" className="mt-0.5 max-md:text-white/90 md:mt-3 md:text-xl md:text-muted-foreground">
          {longDate.format(shown.day)}
        </p>
        {note && <p className="mt-2 text-balance max-md:text-sm md:text-lg md:text-muted-foreground">{note}</p>}
      </div>

      <div className="arrive z-10 col-start-1 row-start-3 flex [--nth:4] items-center justify-center gap-3 px-5 pb-[calc(var(--tabs)+20px)] max-md:text-white md:row-start-4 md:mt-8 md:justify-start md:p-0">
        <Button
          variant="ghost"
          size="icon"
          aria-label={copied ? "Copied" : "Copy"}
          onClick={copy}
          className="h-14 w-14 shrink-0 max-md:bg-white/20 max-md:backdrop-blur-md max-md:hover:bg-white/30 md:order-2 md:bg-foreground/[0.07]"
        >
          {copied ? <DrawnTick /> : <Copy />}
        </Button>
        {index > 0 ? (
          <Button
            size="lg"
            className="h-14 min-w-0 max-w-[16rem] flex-1 px-5 text-lg md:min-w-[208px] md:flex-none md:px-7 max-md:bg-white max-md:text-[#121815] max-md:hover:bg-white/90"
            onClick={() => goTo(0)}
          >
            Back to today
          </Button>
        ) : (
          <Button
            size="lg"
            aria-pressed={confessed}
            onClick={handleConfess}
            className={cn(
              "h-14 min-w-0 max-w-[16rem] flex-1 px-5 text-lg md:min-w-[208px] md:flex-none md:px-7",
              confessed
                ? "max-md:bg-white/20 max-md:text-white max-md:backdrop-blur-md max-md:hover:bg-white/30 md:bg-accent md:text-foreground md:hover:bg-accent"
                : "max-md:bg-white max-md:text-[#121815] max-md:hover:bg-white/90"
            )}
          >
            {confessed && <DrawnTick />}
            {confessed ? "Confessed" : "I’ve confessed this"}
          </Button>
        )}
        <Button
          ref={shareButton}
          variant="ghost"
          size="icon"
          aria-label="Share"
          onClick={() => setSharing(true)}
          className="h-14 w-14 shrink-0 max-md:bg-white/20 max-md:backdrop-blur-md max-md:hover:bg-white/30 md:order-3 md:bg-foreground/[0.07]"
        >
          <Share2 />
        </Button>
      </div>

      <div className="col-start-1 row-start-4 px-4 pt-6 md:row-start-3 md:-ml-3 md:mt-8 md:max-w-md md:p-0">
        <Days
          dates={cards.map(({ day }) => day).reverse()}
          today={today}
          days={days}
          covered={streak.covered}
          chosen={shown.key}
          onChoose={(day) => goTo(cards.findIndex(({ key }) => key === day))}
        />
      </div>

      {(!hasReminder || !profile.name) && (
        <div className="col-start-1 flex flex-wrap justify-center gap-x-6 px-5 pt-3 md:row-start-5 md:self-start md:justify-start md:px-0 md:pt-6">
          {!hasReminder && (
            <button type="button" onClick={openReminder} className="link flex h-11 items-center gap-1.5 font-medium">
              <BellPlus className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              Set a daily reminder
            </button>
          )}
          {!profile.name && (
            <button type="button" onClick={openProfile} className="link flex h-11 items-center gap-1.5 font-medium">
              <UserPen className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              Add your name
            </button>
          )}
        </div>
      )}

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
