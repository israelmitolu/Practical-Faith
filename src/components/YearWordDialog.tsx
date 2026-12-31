import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, Check, Plus, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useVerseHearts } from "@/hooks/use-verse-hearts";
import { useVerses } from "@/hooks/use-verses";
import { useYearWord } from "@/hooks/use-year-word";
import { categoriesOf, getByIds, searchConfessions } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/motion";
import { plain } from "@/lib/rich-text";
import { isBuiltIn, type Confession, type UserConfession } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  findScriptures,
  LONGEST_THEME,
  MOST_SCRIPTURES,
  SUGGESTED,
  YEAR_WORD_ID,
  type YearWord,
} from "@/lib/year-word";

/** Of each kind before searching, and of what a search finds. */
const FEW = 5;
const MOST = 30;

/** Scrolls up and down only. The margins leave room for focus rings, which it would cut off. */
const SCROLLS = "-mx-3 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-1";

const Words = ({ confession }: { confession: Confession }) => (
  <span className="block min-w-0 flex-1">
    {isBuiltIn(confession) && (
      <span className="mb-0.5 block text-sm text-muted-foreground">{confession.scripture}</span>
    )}
    <span className="line-clamp-2 break-words font-confession text-lg leading-snug">
      {plain(confession.text)}
    </span>
  </span>
);

interface Choosing {
  ids: string[];
  onChange: (ids: string[]) => void;
}

const Choices = ({
  title,
  confessions,
  ids,
  onChange,
}: { title?: string; confessions: Confession[] } & Choosing) =>
  confessions.length > 0 && (
    <section aria-label={title ?? "Results"}>
      {title && <h3 className="mb-1 text-muted-foreground">{title}</h3>}
      <ul className="-mx-3">
        {confessions.map((confession) => {
          const chosen = ids.includes(confession.id);
          return (
            <li key={confession.id}>
              <button
                type="button"
                aria-pressed={chosen}
                disabled={!chosen && ids.length >= MOST_SCRIPTURES}
                onClick={() =>
                  onChange(
                    chosen ? ids.filter((id) => id !== confession.id) : [...ids, confession.id]
                  )
                }
                className="flex w-full items-center gap-4 rounded-2xl px-3 py-3 text-left hover:bg-foreground/5 disabled:pointer-events-none disabled:opacity-50"
              >
                <Words confession={confession} />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                    chosen
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-foreground/30"
                  )}
                >
                  {chosen && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

/** Finds scriptures, or something of their own. */
const Finder = ({
  own,
  ids,
  onChange,
  onDone,
}: { own: UserConfession[]; onDone: () => void } & Choosing) => {
  const verses = useVerses();
  const { mine } = useVerseHearts();
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const results = searching ? searchConfessions(query, own, verses) : [];
  const choosing = { ids, onChange };

  return (
    // As tall as it can be from the start, so that it doesn't jump as they search.
    <div className="flex h-[calc(min(42rem,85dvh)-3rem)] flex-col gap-5">
      <DialogHeader className="flex-row items-center gap-1 space-y-0">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back"
          tip={false}
          autoFocus
          onClick={onDone}
          className="-my-2 -ml-3"
        >
          <ArrowLeft />
        </Button>
        <DialogTitle className="text-2xl md:text-2xl">Choose up to {MOST_SCRIPTURES}</DialogTitle>
      </DialogHeader>
      <search className="relative block shrink-0">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search scriptures and confessions"
          placeholder="Try “strength” or “Psalm 91”"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 rounded-full pl-11"
        />
      </search>
      <div className={cn(SCROLLS, "flex-1 space-y-4")}>
        {searching ? (
          <>
            <p role="status" className={results.length ? "sr-only" : "text-muted-foreground"}>
              {results.length
                ? `${results.length} ${results.length === 1 ? "result" : "results"}`
                : `No results for “${query.trim()}”`}
            </p>
            <Choices confessions={results.slice(0, MOST)} {...choosing} />
          </>
        ) : (
          <>
            <Choices title="Yours" confessions={own.slice(0, FEW)} {...choosing} />
            <Choices
              title="Hearted"
              confessions={getByIds(mine, verses).slice(0, FEW)}
              {...choosing}
            />
            <Choices
              title="For a new year"
              confessions={getByIds(SUGGESTED, verses)}
              {...choosing}
            />
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4">
        <p role="status" className="text-muted-foreground">
          {ids.length} of {MOST_SCRIPTURES} chosen
        </p>
        <Button size="lg" onClick={onDone} className="px-8">
          Done
        </Button>
      </div>
    </div>
  );
};

type Chosen = Omit<YearWord, "year">;

const WordForm = ({
  word,
  year,
  own,
  onSave,
  onRemove,
}: {
  word: Chosen | null;
  year: number;
  own: UserConfession[];
  onSave: (word: Chosen) => void;
  onRemove: () => void;
}) => {
  const verses = useVerses();
  const [theme, setTheme] = useState(word?.theme ?? "");
  const [saved, setIds] = useState(word?.ids ?? []);
  const [finding, setFinding] = useState(false);
  const wasFinding = useRef(false);

  const scriptures = findScriptures(saved, own, verses);
  // One that isn't found is gone, unless the verses just haven't loaded.
  const ids = verses.length ? scriptures.map((c) => c.id) : saved;
  const ready = !!theme.trim() || ids.length > 0;
  const category = (scriptures[0] && categoriesOf(scriptures[0])[0]?.value) ?? "faith";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (ready) onSave({ theme, ids });
  };

  if (finding) {
    return (
      <Finder
        own={own}
        ids={ids}
        onChange={setIds}
        onDone={() => {
          wasFinding.current = true;
          setFinding(false);
        }}
      />
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-2xl md:text-3xl">My word for {year}</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-col gap-6">
        <div className={cn(SCROLLS, "space-y-7")}>
          <div style={{ "--mark": `var(--mark-${category})` } as CSSProperties}>
            <Label htmlFor="year-theme" className="block text-muted-foreground">
              Theme
            </Label>
            {/* Written over a highlighter stroke, with a line of ink under it while they type. */}
            <input
              id="year-theme"
              autoComplete="off"
              maxLength={LONGEST_THEME}
              placeholder="Such as “Overflow”"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="block h-14 w-full border-b-[6px] border-[var(--mark)] bg-transparent font-confession text-3xl placeholder:text-muted-foreground/70 focus-visible:shadow-[0_2px_0_rgb(var(--foreground))] focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Standing on</h3>
            {scriptures.length > 0 && (
              <ul className="mb-3 space-y-2">
                {scriptures.map((confession) => (
                  <li
                    key={confession.id}
                    className="flex items-center gap-2 rounded-2xl bg-foreground/5 py-3 pl-4 pr-2"
                  >
                    <Words confession={confession} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Take out ${isBuiltIn(confession) ? confession.scripture : "your confession"}`}
                      // It would reach past the edge of the dialog.
                      tip={false}
                      onClick={() => setIds(ids.filter((id) => id !== confession.id))}
                      className="shrink-0"
                    >
                      <X />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {ids.length < MOST_SCRIPTURES && (
              <Button
                type="button"
                variant="outline"
                autoFocus={wasFinding.current}
                onClick={() => setFinding(true)}
              >
                <Plus />
                {ids.length ? "Add another" : "Add a scripture"}
              </Button>
            )}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button type="submit" size="lg" disabled={!ready} className="flex-1">
            Save
          </Button>
          {word && (
            <Button type="button" size="lg" variant="ghost" onClick={onRemove}>
              Remove
            </Button>
          )}
        </div>
      </form>
    </>
  );
};

/** Shows someone what they've just saved, or says where it is. */
const useReveal = () => {
  const navigate = useNavigate();
  return () =>
    // Once the page has it.
    setTimeout(() => {
      const section = document.getElementById(YEAR_WORD_ID);
      if (section) {
        const behavior = prefersReducedMotion() ? "auto" : "smooth";
        const isTall = section.offsetHeight > window.innerHeight * 0.6;
        return section.scrollIntoView({ block: isTall ? "start" : "center", behavior });
      }
      toast("Saved to your home page", {
        action: { label: "View", onClick: () => navigate("/") },
      });
    }, 50);
};

/** Where someone gives their year a theme, and chooses what it stands on. */
export const YearWordDialog = ({
  open,
  onOpenChange,
  own,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  own: UserConfession[];
}) => {
  const { word, year, choose, clear } = useYearWord();
  const reveal = useReveal();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="flex flex-col gap-5 overflow-hidden sm:max-w-lg"
      >
        <WordForm
          word={word}
          year={year}
          own={own}
          onSave={(chosen) => {
            choose(chosen);
            onOpenChange(false);
            reveal();
          }}
          onRemove={() => {
            clear();
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
