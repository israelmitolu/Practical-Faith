import { useState } from "react";
import { Search } from "lucide-react";
import { AddIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useApp } from "@/hooks/use-app";
import { useVerseHearts } from "@/hooks/use-verse-hearts";
import { useVerses } from "@/hooks/use-verses";
import { getByIds, searchConfessions } from "@/lib/data";
import { plain } from "@/lib/rich-text";
import { isBuiltIn, type Confession } from "@/lib/types";
import { SUGGESTED } from "@/lib/year-word";

/** Of each kind before searching, and of what a search finds. */
const FEW = 5;
const MOST = 30;

const Choices = ({
  title,
  confessions,
  chosen,
  onChoose,
}: {
  title?: string;
  confessions: Confession[];
  chosen?: string;
  onChoose: (id: string) => void;
}) =>
  confessions.length > 0 && (
    <section aria-label={title ?? "Results"}>
      {title && <h3 className="mb-1 font-medium text-muted-foreground">{title}</h3>}
      <ul className="-mx-3">
        {confessions.map((confession) => (
          <li key={confession.id}>
            <button
              type="button"
              aria-pressed={confession.id === chosen}
              onClick={() => onChoose(confession.id)}
              className="w-full rounded-2xl px-3 py-3 text-left hover:bg-foreground/5 aria-pressed:bg-foreground/10"
            >
              <span className="line-clamp-3 font-confession text-lg leading-snug">
                {plain(confession.text)}
              </span>
              {isBuiltIn(confession) && (
                <span className="mt-1 block text-sm text-muted-foreground">
                  {confession.scripture}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

const Picker = ({
  chosen,
  onChoose,
  onWrite,
  onRemove,
}: {
  chosen?: string;
  onChoose: (id: string) => void;
  onWrite: () => void;
  onRemove: () => void;
}) => {
  const { own } = useApp();
  const verses = useVerses();
  const { mine } = useVerseHearts();
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const results = searching ? searchConfessions(query, own.confessions, verses) : [];
  const choices = { chosen, onChoose };

  return (
    <div className="space-y-5">
      <search className="relative block">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search confessions"
          placeholder="Try “strength” or “Psalm 91”"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 pl-11"
        />
      </search>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onWrite}>
          <AddIcon />
          Write your own
        </Button>
        {chosen && (
          <Button variant="ghost" onClick={onRemove}>
            Remove my word
          </Button>
        )}
      </div>

      {searching ? (
        <>
          <p role="status" className={results.length ? "sr-only" : "text-muted-foreground"}>
            {results.length
              ? `${results.length} ${results.length === 1 ? "result" : "results"}`
              : `No results for “${query.trim()}”`}
          </p>
          <Choices confessions={results.slice(0, MOST)} {...choices} />
        </>
      ) : (
        <>
          <Choices title="Yours" confessions={own.confessions.slice(0, FEW)} {...choices} />
          <Choices title="Hearted" confessions={getByIds(mine, verses).slice(0, FEW)} {...choices} />
          <Choices title="For a new year" confessions={getByIds(SUGGESTED, verses)} {...choices} />
        </>
      )}
    </div>
  );
};

/** Where someone chooses their word for the year. */
export const YearWordDialog = ({
  open,
  onOpenChange,
  year,
  ...picker
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: number;
} & Parameters<typeof Picker>[0]) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent aria-describedby={undefined} className="content-start sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>My word for {year}</DialogTitle>
      </DialogHeader>
      <Picker {...picker} />
    </DialogContent>
  </Dialog>
);
