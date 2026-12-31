import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Pencil, Share2 } from "lucide-react";
import { Mark } from "@/components/Mark";
import { PictureDialog } from "@/components/PictureDialog";
import { RichText } from "@/components/RichText";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { useVerses } from "@/hooks/use-verses";
import { useYearWord } from "@/hooks/use-year-word";
import { categoriesOf } from "@/lib/data";
import { isBuiltIn } from "@/lib/types";
import { cn } from "@/lib/utils";
import { findWord, themeAsConfession, YEAR_WORD_ID } from "@/lib/year-word";

/** Longer than this, a scripture on its own is set smaller. */
const LONG = 180;
/** Whether a theme fits on one line of a phone, and so on one stroke. Capitals are wider. */
const fitsOneStroke = (theme: string) =>
  theme.length + (theme.match(/\p{Lu}/gu)?.length ?? 0) * 0.4 <= 13;

/**
 * What someone is holding on to this year: a theme, a scripture, or both. Or an offer to
 * choose one. Once chosen it stays on Home all year. The offer is there around the new year,
 * and on Mine the rest of the time.
 */
export const YearWord = ({ on }: { on: "home" | "mine" }) => {
  const { own, openYearWord } = useApp();
  const { word, year, inSeason } = useYearWord();
  const verses = useVerses(!!word?.id);
  const [sharing, setSharing] = useState(false);
  const shareButton = useRef<HTMLButtonElement>(null);

  const theme = word?.theme ?? "";
  // Something of their own that they've since deleted isn't there to find.
  const scripture = word?.id ? findWord(word, own.confessions, verses) : undefined;
  // The same one each time, so that the image isn't drawn again for nothing.
  const main = useMemo(
    () => (theme ? themeAsConfession(theme, scripture) : scripture),
    [theme, scripture]
  );
  const isLoading = !!word && !main && verses.length === 0;
  const isOnHome = !!main || inSeason;
  if (isLoading || isOnHome !== (on === "home")) return null;

  const title = `My word for ${year}`;
  const category = (main && categoriesOf(main)[0]?.value) ?? "faith";
  const words = scripture && (
    <>
      <RichText
        confession={scripture}
        className={cn(
          "line-clamp-[14] max-w-4xl text-pretty break-words font-confession",
          theme ? "text-xl md:text-2xl" : "mt-4 md:mt-6",
          !theme && (scripture.text.length > LONG ? "text-xl md:text-2xl" : "text-3xl md:text-5xl"),
          // After the sizes, which would undo it.
          "leading-snug md:leading-snug"
        )}
      />
      {isBuiltIn(scripture) && (
        <p className="mt-3 text-muted-foreground">{scripture.scripture}</p>
      )}
    </>
  );

  return (
    <section id={main ? YEAR_WORD_ID : undefined} className={cn(on === "mine" && "mb-10")}>
      {main ? (
        <>
          <div
            className={cn(
              "grid gap-y-5",
              theme && "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-x-16"
            )}
          >
            <div>
              <h2 className="-rotate-1 font-hand text-2xl leading-tight md:text-[2rem]">
                {title}
              </h2>
              {theme ? (
                <p
                  className="mt-3 break-words font-confession text-[min(3rem,12.3vw)] leading-[1.2] md:mt-5 md:text-7xl md:leading-[1.2]"
                  style={{ "--mark": `var(--mark-${category})` } as CSSProperties}
                >
                  {fitsOneStroke(theme) ? (
                    <Mark category={category}>{theme}</Mark>
                  ) : (
                    <mark className="marked">{theme}</mark>
                  )}
                </p>
              ) : (
                words
              )}
            </div>
            {/* Beside the theme, and not its title. */}
            <div className={cn(theme && "lg:pt-[4.25rem]")}>
              {theme && words}
              <div className="mt-5 flex flex-wrap gap-2">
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
            support={theme ? scripture : undefined}
            returnTo={shareButton}
          />
        </>
      ) : (
        <>
          <h2 className="heading">{title}</h2>
          <p className="mt-1.5 max-w-prose text-lg text-muted-foreground">
            Give your year a theme, and a scripture to stand on.
          </p>
          <Button size="lg" className="mt-4" onClick={openYearWord}>
            Choose my word
          </Button>
        </>
      )}
    </section>
  );
};
