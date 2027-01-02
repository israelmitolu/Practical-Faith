import { useId, useMemo, useRef, useState } from "react";
import { Pencil, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { PictureDialog } from "@/components/PictureDialog";
import { RichText } from "@/components/RichText";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { usePassages } from "@/hooks/use-bible";
import { useToday } from "@/hooks/use-today";
import { useVerses } from "@/hooks/use-verses";
import { useYearWord } from "@/hooks/use-year-word";
import { parsePassageId, placeOf } from "@/lib/bible";
import { fromDayKey } from "@/lib/date";
import { seedFrom } from "@/lib/seed";
import { dayNumber, designFor } from "@/lib/picture/design";
import { pictureUrl } from "@/lib/picture/pictures";
import { plain } from "@/lib/rich-text";
import { isBuiltIn, type Confession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { findScriptures, themeAsConfession, YEAR_WORD_ID } from "@/lib/year-word";

/** "John 3:16", or the first few of their own words. */
const labelOf = (confession: Confession) =>
  isBuiltIn(confession)
    ? confession.scripture.replace(/ BSB$/, "")
    : `${plain(confession.text).split(/\s+/).slice(0, 3).join(" ")}…`;

/**
 * The scriptures under a theme, one at a time. Each day another one comes first, so that
 * they all get said, and the rest are a tap away.
 */
const Scriptures = ({ scriptures, today }: { scriptures: Confession[]; today: string }) => {
  const turn = dayNumber(fromDayKey(today)) % scriptures.length;
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked !== null && picked < scriptures.length ? picked : turn;
  const scripture = scriptures[index];
  const several = scriptures.length > 1;
  const place = isBuiltIn(scripture) ? placeOf(scripture.scripture) : undefined;
  const id = useId();

  return (
    <div>
      {several && (
        <div
          role="group"
          aria-label="Scriptures"
          className="mb-5 flex flex-wrap gap-2 md:mb-7"
        >
          {scriptures.map((each, i) => (
            <button
              key={each.id}
              type="button"
              aria-pressed={i === index}
              aria-controls={id}
              onClick={() => setPicked(i)}
              className={cn(
                "h-10 max-w-full truncate rounded-full px-4 font-medium transition-colors",
                i === index
                  ? "bg-foreground text-background"
                  : "bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
              )}
            >
              {labelOf(each)}
            </button>
          ))}
        </div>
      )}
      <div id={id} key={scripture.id} className={cn(picked !== null && "duration-300 animate-in fade-in")}>
        {several && index === turn && (
          <p className="mb-1.5 font-semibold text-gold">Say this one today</p>
        )}
        <RichText
          confession={scripture}
          className="line-clamp-[9] text-pretty md:line-clamp-[16] break-words font-scripture text-xl leading-relaxed md:text-2xl md:leading-relaxed"
        />
        {isBuiltIn(scripture) && (
          <p className="mt-3 text-muted-foreground">
            {place ? (
              <Link to={place} className="rounded-sm underline underline-offset-4">
                {several ? "Read the chapter" : scripture.scripture}
              </Link>
            ) : (
              scripture.scripture
            )}
          </p>
        )}
      </div>
    </div>
  );
};

/** Big, unless there's a lot of it or a word too long for a phone. */
const sizeOf = (theme: string) => {
  const longest = Math.max(...theme.split(/\s+/).map((word) => word.length));
  if (theme.length > 32 || longest > 12) return "text-[calc(min(2.25rem,9.5vw)*var(--fit,1))] md:text-[calc(3rem*var(--fit,1))]";
  return "text-[calc(min(3.25rem,13.5vw)*var(--fit,1))] md:text-[calc(3.75rem*var(--fit,1))] lg:text-[calc(4.5rem*var(--fit,1))]";
};

/**
 * What someone is holding on to this year: a theme, scriptures, or both. Or an offer to
 * choose one. The theme is on a picture, the one its share image starts with. Once chosen it
 * stays on Home all year. The offer is there around the new year, and on the profile the
 * rest of the time.
 */
export const YearWord = ({ on }: { on: "home" | "profile" }) => {
  const { own, openYearWord } = useApp();
  const today = useToday();
  const { word, year, inSeason } = useYearWord();
  const verses = useVerses(!!word?.ids.length);
  const passages = usePassages(word?.ids);
  const [sharing, setSharing] = useState(false);
  const shareButton = useRef<HTMLButtonElement>(null);

  const theme = word?.theme ?? "";
  // The same ones each time, so that the image isn't drawn again for nothing.
  const { scriptures, main, support } = useMemo(() => {
    const scriptures = word ? findScriptures(word.ids, own.confessions, [...verses, ...passages]) : [];
    return theme
      ? { scriptures, main: themeAsConfession(theme, scriptures[0]), support: scriptures }
      : { scriptures, main: scriptures[0], support: scriptures.slice(1) };
  }, [word, theme, own.confessions, verses, passages]);
  const isLoading = !!word && !main && (verses.length === 0 || word.ids.some(parsePassageId));
  const isOnHome = !!main || inSeason;
  if (isLoading || isOnHome !== (on === "home")) return null;

  const title = `My word for ${year}`;
  // Without a theme, where the scripture is says what the year is about.
  const headline = theme || (main && isBuiltIn(main) ? labelOf(main) : "");
  const picture = main && designFor(seedFrom(main.id)).background;

  return (
    <section
      id={main ? YEAR_WORD_ID : undefined}
      className={cn("scroll-mt-24", on === "profile" && "mt-14 md:mt-20")}
    >
      {main && picture ? (
        <>
          <div className="overflow-hidden rounded-[2rem] bg-surface md:grid md:min-h-[448px] md:grid-cols-2">
            <div className="relative isolate flex min-h-[272px] flex-col justify-end overflow-hidden bg-[#15201b] text-white">
              <img
                src={pictureUrl(picture, 1080)}
                alt=""
                loading="lazy"
                className="absolute inset-0 -z-10 h-full w-full object-cover"
              />
              {/* The shade starts where the words do, so they can be read on any picture, even a
                  white one, and the rest of it stays clear. */}
              <div className="bg-[linear-gradient(to_top,rgb(0_0_0/0.72),rgb(0_0_0/0.56)_calc(100%-6rem),rgb(0_0_0/0.22)_calc(100%-2.75rem),transparent)] px-6 pb-6 pt-24 md:px-10 md:pb-10">
                <h2 className={cn("text-lg md:text-xl", !headline && "title")}>
                  {title}
                </h2>
                {headline && (
                  <p
                    className={cn(
                      "mt-1 text-balance break-words font-semibold tracking-[-0.025em] md:mt-2",
                      sizeOf(headline),
                      // After the sizes, which would undo it.
                      "leading-[1.08] md:leading-[1.08] lg:leading-[1.08]"
                    )}
                  >
                    {headline}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-7 p-6 md:p-10">
              {scriptures.length > 0 ? (
                <Scriptures scriptures={scriptures} today={today} />
              ) : (
                <p className="text-lg text-muted-foreground">
                  Add a scripture to stand on, and it will be here all year.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button ref={shareButton} variant="outline" onClick={() => setSharing(true)}>
                  <Share2 />
                  Share
                </Button>
                <Button variant="ghost" onClick={openYearWord}>
                  <Pencil />
                  Edit
                </Button>
              </div>
            </div>
          </div>
          <PictureDialog
            open={sharing}
            onOpenChange={setSharing}
            confession={main}
            title={title}
            support={support}
            returnTo={shareButton}
          />
        </>
      ) : (
        <>
          <h2 className="heading">{title}</h2>
          <p className="mt-1.5 max-w-prose text-lg text-muted-foreground">
            Give your year a theme, and scriptures to stand on.
          </p>
          <Button size="lg" className="mt-4" onClick={openYearWord}>
            Choose my word
          </Button>
        </>
      )}
    </section>
  );
};
