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
import { useScrollState } from "@/hooks/use-scroll-state";
import { setBarOver } from "@/lib/bar-colour";
import { celebrate, middleOf } from "@/lib/celebrate";
import { getDailyConfession } from "@/lib/data";
import { dayKey, fromDayKey } from "@/lib/date";
import { prefersReducedMotion } from "@/lib/motion";
import { designOn } from "@/lib/picture/design";
import { findPicture, glowOf, glowTop, pictureUrl } from "@/lib/picture/pictures";
import { milestoneOf, streakOf } from "@/lib/streak";
import { cn } from "@/lib/utils";

const DAYS = 7;
/** How light the colours behind it are in each theme. The same as --glow in index.css. */
const GLOW = { light: 0.86, dark: 0.31 };
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** How long it takes for all the words to light up, and for each to follow the last. */
const SPOKEN = 1900;
const paceOf = (words: number) => Math.min(110, SPOKEN / words);

const sizeOf = (text: string) =>
  text.length < 90
    ? "[--words:32px] md:[--words:44px]"
    : text.length < 150
      ? "[--words:26px] md:[--words:34px]"
      : "[--words:23px] md:[--words:28px]";

/** They're large already, so they only grow a little with the rest of the text. */
const GROWN = "text-[length:calc(var(--words)*min(var(--text-size,1),1.2)*var(--fit-words,1)*var(--fit-short,1))]";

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
 * Today's words on today's picture, to read out loud, with the last week's a swipe or a tap
 * away. All of it fits on most phones at once, since the picture gives up its height first.
 * Behind it are the picture's own colours, which turn into the next day's as it's swiped.
 */
export const TodaysConfession = ({
  today,
  greeting,
  note,
}: {
  today: string;
  greeting: ReactNode;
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

  const section = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  /** The day a tap is taking them to, so that the ones on the way aren't each announced. */
  const going = useRef<number | null>(null);
  /** From one day to the next. Earlier days are to the left, so it scrolls below zero. */
  const stepOf = ({ children }: Element) =>
    (children[0] as HTMLElement).offsetLeft - (children[1] as HTMLElement).offsetLeft;
  const handleSwipe = () => {
    const at = Math.min(DAYS - 1, Math.abs(row.current!.scrollLeft) / stepOf(row.current!));
    section.current!.style.setProperty("--at", at.toFixed(3));
    const near = Math.round(at);
    if (going.current === near) going.current = null;
    if (going.current === null) setIndex(near);
  };
  const goTo = (to: number) => {
    if (to === index) return;
    going.current = to;
    setIndex(to);
    row.current!.scrollTo({
      left: -to * stepOf(row.current!),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };
  /** A hand on it is in charge from there. */
  const takeOver = () => (going.current = null);

  const { scrolled } = useScrollState();
  const { background } = shown.design;
  useEffect(() => {
    if (!scrolled) setBarOver({ light: glowTop(background, GLOW.light), dark: glowTop(background, GLOW.dark) });
    return () => setBarOver(null);
  }, [scrolled, background]);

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
    <section
      ref={section}
      className="hero relative isolate grid grid-cols-1 pt-3 md:mt-4 md:grid-cols-2 md:grid-rows-[1fr_auto_auto_auto_1fr] md:gap-x-12 md:pt-0 lg:gap-x-20"
    >
      <div aria-hidden="true" className="hero-glow">
        {cards.map(({ key, design }, i) => (
          <div key={key} style={{ "--day": i, background: glowOf(design.background) } as CSSProperties} />
        ))}
      </div>

      <div className="arrive md:row-start-2">
        <h1 className="hand text-balance text-[1.75rem] font-semibold leading-tight tracking-[-0.02em] md:text-5xl md:leading-[1.08] md:tracking-[-0.022em] lg:text-[3.5rem]">
          {greeting}
        </h1>
        <p aria-live="polite" className="mt-0.5 text-muted-foreground md:mt-3 md:text-xl">
          {longDate.format(shown.day)}
        </p>
        {note && <p className="mt-2 text-balance md:text-lg md:text-muted-foreground">{note}</p>}
      </div>

      <ul
        ref={row}
        aria-label="The last seven days"
        onScroll={handleSwipe}
        onPointerDown={takeOver}
        onWheel={takeOver}
        className="arrive -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 flex-row-reverse gap-5 overflow-x-auto overscroll-x-contain px-5 [--nth:2] [scrollbar-width:none] md:col-start-2 md:row-span-5 md:row-start-1 md:mx-0 md:mt-0 md:scroll-px-0 md:rounded-[2rem] md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {cards.map(({ key, confession, design }, i) => (
          <li
            key={key}
            aria-hidden={i !== index}
            className="flex w-full shrink-0 snap-center snap-always"
            style={{ "--day": i } as CSSProperties}
          >
            <div className="day-card relative isolate flex min-h-[clamp(272px,calc(100svh-var(--header)-var(--tabs)-312px),480px)] w-full flex-col items-center justify-center overflow-hidden rounded-[1.75rem] bg-[#15201b] px-6 py-10 text-center text-white md:min-h-[min(calc(100svh-112px),736px)] md:rounded-[2rem] md:px-12 md:py-16">
              <img
                src={pictureUrl(design.background, 1080)}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                className="hero-picture absolute -inset-x-[7%] -top-[14%] -z-20 h-[114%] w-[114%] max-w-none object-cover"
              />
              <div
                className="absolute inset-0 -z-10 bg-black"
                style={{ opacity: (findPicture(design.background)?.shade ?? 0.45) + 0.06 }}
              />
              <Words text={confession.text} lighting={i === 0 && lighting} />
              <p className="arrive mt-5 font-medium text-white/90 [--nth:3]">{confession.scripture}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="arrive mt-4 flex items-center gap-2.5 [--nth:4] md:row-start-4 md:mt-8 md:gap-3">
        {index > 0 ? (
          <Button
            size="lg"
            className="h-14 min-w-0 flex-1 px-5 text-lg md:min-w-[208px] md:flex-none md:px-7"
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
              "h-14 min-w-0 flex-1 px-5 text-lg md:min-w-[208px] md:flex-none md:px-7",
              confessed && "bg-foreground/10 text-foreground hover:bg-foreground/10"
            )}
          >
            {confessed && <DrawnTick />}
            {confessed ? "Confessed" : "I’ve confessed this"}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={copied ? "Copied" : "Copy"}
          onClick={copy}
          className="h-14 w-14 shrink-0 bg-foreground/[0.07]"
        >
          {copied ? <DrawnTick /> : <Copy />}
        </Button>
        <Button
          ref={shareButton}
          variant="ghost"
          size="icon"
          aria-label="Share"
          onClick={() => setSharing(true)}
          className="h-14 w-14 shrink-0 bg-foreground/[0.07]"
        >
          <Share2 />
        </Button>
      </div>

      <div className="-mx-1 mt-3 md:row-start-3 md:-ml-3 md:mt-8 md:max-w-md">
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
        <div className="flex flex-wrap justify-center gap-x-6 pt-3 md:row-start-5 md:self-start md:justify-start md:pt-6">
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
