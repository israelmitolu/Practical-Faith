import { useMemo, useRef, useState } from "react";
import { Pencil, Share2 } from "lucide-react";
import { Mark } from "@/components/Mark";
import { PictureDialog } from "@/components/PictureDialog";
import { RichText } from "@/components/RichText";
import { YearWordDialog } from "@/components/YearWordDialog";
import { Button } from "@/components/ui/button";
import { useApp } from "@/hooks/use-app";
import { useVerses } from "@/hooks/use-verses";
import { useYearWord } from "@/hooks/use-year-word";
import { categoriesOf } from "@/lib/data";
import { isBuiltIn } from "@/lib/types";
import { cn } from "@/lib/utils";
import { findWord, themeAsConfession } from "@/lib/year-word";

/** Longer than this, a scripture on its own is set smaller. */
const LONG = 180;

/**
 * What someone is holding on to this year: a theme, a scripture, or both. Or an offer to
 * choose one. Once chosen it stays on Home all year. The offer is there around the new year,
 * and on Mine the rest of the time.
 */
export const YearWord = ({ on }: { on: "home" | "mine" }) => {
  const { own } = useApp();
  const { word, year, inSeason, choose, clear } = useYearWord();
  const verses = useVerses(!!word?.id);
  const [choosing, setChoosing] = useState(false);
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

  return (
    <section className={cn(on === "mine" && "mb-10")}>
      {main ? (
        <>
          <h2 className="font-hand text-xl leading-tight md:text-[1.75rem]">
            <Mark category={categoriesOf(main)[0]?.value ?? "faith"}>{title}</Mark>
          </h2>
          {theme && (
            <p className="mt-4 text-balance break-words font-confession text-4xl leading-tight md:mt-6 md:text-6xl md:leading-tight">
              {theme}
            </p>
          )}
          {scripture && (
            <>
              <RichText
                confession={scripture}
                className={cn(
                  "line-clamp-[14] text-pretty break-words font-confession leading-snug md:leading-snug",
                  theme ? "mt-3 max-w-3xl md:mt-4" : "mt-4 max-w-4xl md:mt-6",
                  theme || scripture.text.length > LONG
                    ? "text-xl md:text-2xl"
                    : "text-2xl md:text-4xl"
                )}
              />
              {isBuiltIn(scripture) && (
                <p className="mt-3 text-muted-foreground">{scripture.scripture}</p>
              )}
            </>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button ref={shareButton} variant="outline" onClick={() => setSharing(true)}>
              <Share2 />
              Share
            </Button>
            <Button variant="ghost" onClick={() => setChoosing(true)}>
              <Pencil />
              Edit
            </Button>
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
          <Button size="lg" className="mt-4" onClick={() => setChoosing(true)}>
            Choose my word
          </Button>
        </>
      )}

      <YearWordDialog
        open={choosing}
        onOpenChange={setChoosing}
        year={year}
        word={main ? word : null}
        onSave={(chosen) => {
          choose(chosen);
          setChoosing(false);
        }}
        onRemove={() => {
          clear();
          setChoosing(false);
        }}
      />
    </section>
  );
};
