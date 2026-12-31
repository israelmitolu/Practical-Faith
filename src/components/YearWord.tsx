import { useRef, useState } from "react";
import { Share2 } from "lucide-react";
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
import { findWord } from "@/lib/year-word";

/** Longer than this, the words are set smaller. */
const LONG = 180;

/**
 * The confession or verse someone is holding on to this year, or an offer to choose one.
 * A chosen one stays on Home all year. The offer is there around the new year, and on Mine
 * the rest of the time.
 */
export const YearWord = ({ on }: { on: "home" | "mine" }) => {
  const { own, openWrite } = useApp();
  const { word, year, inSeason, choose, clear } = useYearWord();
  const verses = useVerses(!!word);
  const [choosing, setChoosing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shareButton = useRef<HTMLButtonElement>(null);

  // Something of their own that they've since deleted isn't there to find.
  const confession = word && findWord(word, own.confessions, verses);
  const isLoading = !!word && !confession && verses.length === 0;
  const isOnHome = !!confession || inSeason;
  if (isLoading || isOnHome !== (on === "home")) return null;

  const title = `My word for ${year}`;
  const [category] = confession ? categoriesOf(confession) : [];

  return (
    <section className={cn(on === "mine" && "mb-10")}>
      {confession ? (
        <>
          <h2 className="font-hand text-xl leading-tight md:text-[1.75rem]">
            <Mark category={category?.value ?? "faith"}>{title}</Mark>
          </h2>
          <RichText
            confession={confession}
            className={cn(
              "mt-4 line-clamp-[14] max-w-4xl text-pretty break-words font-confession leading-snug md:mt-6 md:leading-snug",
              confession.text.length > LONG ? "text-xl md:text-2xl" : "text-2xl md:text-4xl"
            )}
          />
          {isBuiltIn(confession) && (
            <p className="mt-3 text-muted-foreground">{confession.scripture}</p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button ref={shareButton} variant="outline" onClick={() => setSharing(true)}>
              <Share2 />
              Share
            </Button>
            <Button variant="ghost" onClick={() => setChoosing(true)}>
              Change
            </Button>
          </div>
          <PictureDialog
            open={sharing}
            onOpenChange={setSharing}
            confession={confession}
            title={title}
            returnTo={shareButton}
          />
        </>
      ) : (
        <>
          <h2 className="heading">{title}</h2>
          <p className="mt-1.5 max-w-prose text-lg text-muted-foreground">
            Choose a scripture or confession to hold on to all year.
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
        chosen={confession?.id}
        onChoose={(id) => {
          choose(id);
          setChoosing(false);
        }}
        onWrite={() => {
          setChoosing(false);
          openWrite(undefined, choose);
        }}
        onRemove={() => {
          clear();
          setChoosing(false);
        }}
      />
    </section>
  );
};
