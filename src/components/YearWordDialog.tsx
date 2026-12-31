import { useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useVerseHearts } from "@/hooks/use-verse-hearts";
import { useVerses } from "@/hooks/use-verses";
import { useYearWord } from "@/hooks/use-year-word";
import { getByIds, searchConfessions } from "@/lib/data";
import { prefersReducedMotion } from "@/lib/motion";
import { plain } from "@/lib/rich-text";
import { isBuiltIn, type Confession, type UserConfession } from "@/lib/types";
import {
  findWord,
  LONGEST_THEME,
  SUGGESTED,
  YEAR_WORD_ID,
  type YearWord,
} from "@/lib/year-word";

/** Of each kind before searching, and of what a search finds. */
const FEW = 5;
const MOST = 30;

const Words = ({ confession, short }: { confession: Confession; short?: boolean }) => (
  <>
    <span
      className={`${short ? "line-clamp-3" : "line-clamp-6"} font-confession text-lg leading-snug`}
    >
      {plain(confession.text)}
    </span>
    {isBuiltIn(confession) && (
      <span className="mt-1 block text-sm text-muted-foreground">{confession.scripture}</span>
    )}
  </>
);

const Choices = ({
  title,
  confessions,
  onChoose,
}: {
  title?: string;
  confessions: Confession[];
  onChoose: (id: string) => void;
}) =>
  confessions.length > 0 && (
    <section aria-label={title ?? "Results"}>
      {title && <h3 className="mb-1 text-muted-foreground">{title}</h3>}
      <ul className="-mx-3">
        {confessions.map((confession) => (
          <li key={confession.id}>
            <button
              type="button"
              onClick={() => onChoose(confession.id)}
              className="w-full rounded-2xl px-3 py-3 text-left hover:bg-foreground/5"
            >
              <Words confession={confession} short />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

/** Finds a scripture, or something of their own. */
const Finder = ({
  own,
  onChoose,
}: {
  own: UserConfession[];
  onChoose: (id: string) => void;
}) => {
  const verses = useVerses();
  const { mine } = useVerseHearts();
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const results = searching ? searchConfessions(query, own, verses) : [];

  return (
    <div className="space-y-4">
      <search className="relative block">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id="year-scripture"
          type="search"
          placeholder="Try “strength” or “Psalm 91”"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          // It searches as they type. Enter would save the form.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          className="h-12 pl-11"
        />
      </search>
      {searching ? (
        <>
          <p role="status" className={results.length ? "sr-only" : "text-muted-foreground"}>
            {results.length
              ? `${results.length} ${results.length === 1 ? "result" : "results"}`
              : `No results for “${query.trim()}”`}
          </p>
          <Choices confessions={results.slice(0, MOST)} onChoose={onChoose} />
        </>
      ) : (
        <>
          <Choices title="Yours" confessions={own.slice(0, FEW)} onChoose={onChoose} />
          <Choices
            title="Hearted"
            confessions={getByIds(mine, verses).slice(0, FEW)}
            onChoose={onChoose}
          />
          <Choices
            title="For a new year"
            confessions={getByIds(SUGGESTED, verses)}
            onChoose={onChoose}
          />
        </>
      )}
    </div>
  );
};

type Chosen = Omit<YearWord, "year">;

const WordForm = ({
  word,
  own,
  onSave,
  onRemove,
}: {
  word: Chosen | null;
  own: UserConfession[];
  onSave: (word: Chosen) => void;
  onRemove: () => void;
}) => {
  const verses = useVerses();
  const [theme, setTheme] = useState(word?.theme ?? "");
  const [id, setId] = useState(word?.id ?? "");
  const scripture = id ? findWord({ id }, own, verses) : undefined;
  const ready = !!theme.trim() || !!scripture;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // One that isn't found is gone, unless the verses just haven't loaded.
    if (ready) onSave({ theme, id: scripture || !verses.length ? id : "" });
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-col gap-5">
      {/* The margins leave room for focus rings, which scrolling would cut off. */}
      <div className="-mx-2 min-h-0 space-y-6 overflow-y-auto px-2 py-1">
        <div>
          <Label htmlFor="year-theme" className="mb-2 block">
            Theme
          </Label>
          <Input
            id="year-theme"
            autoComplete="off"
            maxLength={LONGEST_THEME}
            placeholder="Such as “Overflow”"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="h-14 font-confession text-2xl"
          />
        </div>
        <div>
          <Label htmlFor={scripture ? undefined : "year-scripture"} className="mb-2 block">
            Scripture to stand on
          </Label>
          {scripture ? (
            <div className="flex items-start gap-2 rounded-2xl bg-foreground/5 py-3 pl-4 pr-2">
              <div className="min-w-0 flex-1 py-1">
                <Words confession={scripture} />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Choose another scripture"
                onClick={() => setId("")}
              >
                <X />
              </Button>
            </div>
          ) : (
            <Finder own={own} onChoose={setId} />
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
        return section.scrollIntoView({ block: "center", behavior });
      }
      toast("Saved to your home page", {
        action: { label: "View", onClick: () => navigate("/") },
      });
    }, 50);
};

/** Where someone gives their year a theme, and chooses the scripture under it. */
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
        className="flex flex-col overflow-hidden sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>My word for {year}</DialogTitle>
        </DialogHeader>
        <WordForm
          word={word}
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
