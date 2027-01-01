import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, NotebookPen, X } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { NoteDialog } from "@/components/NoteDialog";
import { PageHeader } from "@/components/PageHeader";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useChapter } from "@/hooks/use-bible";
import { useMarks } from "@/hooks/use-marks";
import { useTitle } from "@/hooks/use-title";
import {
  addressOf,
  findBySlug,
  nameOf,
  neighbour,
  parsePassageId,
  readPassage,
  titleAndVerse,
  type Chapters,
  type Reference,
} from "@/lib/bible";
import {
  COLOURS,
  highlightsIn,
  inkOf,
  noteId,
  notesIn,
  paint,
  type Colour,
  type Passage,
  type VerseMark,
} from "@/lib/marks";
import { readSetting, writeSetting } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { findVersion, VERSIONS, type Version } from "@/lib/versions";
import { hasYouVersion, readLent } from "@/lib/youversion";
import NotFound from "./NotFound";

interface Range {
  first: number;
  last: number;
}

const parseRange = (text: string | null, most: number): Range | null => {
  const [, first, last = first] = /^(\d+)(?:-(\d+))?$/.exec(text ?? "") ?? [];
  const range = { first: Number(first), last: Math.min(Number(last), most) };
  return range.first >= 1 && range.first <= range.last ? range : null;
};

/** One verse, or from the first tapped to the next. Tapping one that's picked starts again. */
const pick = (now: Range | null, verse: number): Range | null => {
  if (!now) return { first: verse, last: verse };
  if (verse >= now.first && verse <= now.last) {
    return now.first === now.last ? null : { first: verse, last: verse };
  }
  return { first: Math.min(now.first, verse), last: Math.max(now.last, verse) };
};

interface ChapterMarks {
  /** By verse. */
  colours: Map<number, string>;
  notes: Passage[];
}

const marksOf = (marks: VerseMark[], { book, chapter }: Reference): ChapterMarks => {
  const here = marks.filter(({ id }) => id.startsWith(`${book.slug}-${chapter}:`));
  const colours = new Map<number, string>();
  for (const { reference, colour } of highlightsIn(here)) {
    for (let verse = reference.first; verse <= reference.last; verse++) {
      colours.set(verse, colour);
    }
  }
  return { colours, notes: notesIn(here) };
};

/** The note on these verses, or the one that a single verse is part of. */
const noteFor = (notes: Passage[], { first, last }: Range) =>
  notes.find(({ reference: r }) => r.first === first && r.last === last) ??
  (first === last
    ? notes.find(({ reference: r }) => r.first <= first && r.last >= first)
    : undefined);

/** What to do with the verses that are picked, in reach of a thumb. */
const Picked = ({
  chapters,
  reference,
  version,
  marks,
  onPaint,
  onNote,
  onClear,
}: {
  chapters: Chapters;
  reference: Reference & Range;
  version: Version;
  marks: ChapterMarks;
  onPaint: (colour: Colour | "") => void;
  onNote: () => void;
  onClear: () => void;
}) => {
  const passage = readPassage(chapters, reference, version.id);
  if (!passage) return null;
  const colours = new Set<string | undefined>();
  for (let verse = reference.first; verse <= reference.last; verse++) {
    colours.add(marks.colours.get(verse));
  }
  /** What's on all of them. */
  const current = colours.size === 1 ? [...colours][0] : undefined;
  const note = noteFor(marks.notes, reference);

  return (
    <div
      role="group"
      aria-label={nameOf(reference)}
      className="glass glass-thick fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom)-0.5rem)+4.75rem)] z-40 mx-auto max-w-md rounded-[1.75rem] p-2 duration-200 animate-in slide-in-from-bottom-3 md:bottom-6"
    >
      <div className="flex items-center justify-between gap-2 pl-3">
        <p role="status" className="min-w-0 truncate font-medium">
          {nameOf(reference)}
        </p>
        <div className="flex shrink-0">
          <ShareActions confession={passage} />
          <Button variant="ghost" size="icon" aria-label="Clear" onClick={onClear}>
            <X />
          </Button>
        </div>
      </div>
      {note && (
        <p className="line-clamp-2 break-words px-3 pb-1.5 text-muted-foreground">{note.note}</p>
      )}
      <div className="flex items-center justify-between gap-1">
        <div role="group" aria-label="Highlight" className="flex">
          {(Object.keys(COLOURS) as Colour[]).map((colour) => (
            <button
              key={colour}
              type="button"
              aria-label={colour[0].toUpperCase() + colour.slice(1)}
              aria-pressed={colour === current}
              // Once more takes it off.
              onClick={() => onPaint(colour === current ? "" : colour)}
              className="flex h-11 w-9 items-center justify-center rounded-full min-[380px]:w-11"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-foreground/15 transition-transform active:scale-90"
                style={{ background: inkOf(colour) }}
              >
                {colour === current && <Check className="h-5 w-5" aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          onClick={onNote}
          aria-label={note ? "Edit note" : undefined}
          className="px-3"
        >
          <NotebookPen />
          Note
        </Button>
      </div>
    </div>
  );
};

const Verses = ({
  chapters,
  reference,
  version,
}: {
  chapters: Chapters;
  reference: Reference;
  version: Version;
}) => {
  const verses = chapters[reference.chapter - 1];
  const [params] = useSearchParams();
  const [range, setRange] = useState(() => parseRange(params.get("v"), verses.length));
  const [asked] = useState(range?.first);
  const start = useRef<HTMLLIElement>(null);
  const { marks, change } = useMarks();
  const here = useMemo(() => marksOf(marks, reference), [marks, reference]);
  const [noting, setNoting] = useState<string | null>(null);
  /** Goes back to the verse, since what was pressed may have gone. */
  const returnTo = useRef<HTMLElement | null>(null);
  const note = (id: string, first: number) => {
    returnTo.current = list.current?.querySelector(`[data-verse="${first}"]`) ?? null;
    setNoting(id);
  };
  const list = useRef<HTMLOListElement>(null);
  const noted = noting ? parsePassageId(noting) : null;
  const [title] = titleAndVerse(verses[0]);

  // Someone who came for a verse is taken to it, after the page has gone to its top.
  useEffect(() => {
    const frame = requestAnimationFrame(() => start.current?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const clear = (e: KeyboardEvent) => {
      // Escape also closes a menu or a dialog, which comes first.
      if (e.key === "Escape" && !e.defaultPrevented) setRange(null);
    };
    addEventListener("keydown", clear);
    return () => removeEventListener("keydown", clear);
  }, []);

  return (
    <>
      {title && <p className="mb-5 font-confession text-lg italic text-muted-foreground">{title}</p>}
      <ol ref={list} className="-mx-3 font-confession text-[1.3125rem] leading-[1.6] md:text-2xl md:leading-[1.65]">
        {verses.map((text, i) => {
          const number = i + 1;
          const verse = titleAndVerse(text)[1];
          const picked = !!range && number >= range.first && number <= range.last;
          const colour = here.colours.get(number);
          // Shown after the last of the verses it's on.
          const notes = here.notes.filter(({ reference: r }) => r.last === number);
          return (
            verse && (
              <li key={number} ref={number === asked ? start : undefined} className="relative">
                <button
                  type="button"
                  data-verse={number}
                  aria-pressed={picked}
                  onClick={() => {
                    // Choosing words to copy isn't a tap.
                    if (getSelection()?.isCollapsed !== false) setRange(pick(range, number));
                  }}
                  className={cn(
                    "grid w-full select-text grid-cols-[1.75rem_minmax(0,1fr)] rounded-xl px-3 py-1.5 text-left transition-colors",
                    picked
                      ? "bg-foreground/[0.08]"
                      : "[@media(hover:hover)]:hover:bg-foreground/[0.03]",
                    // Together they're one passage.
                    picked && number > range.first && "rounded-t-none",
                    picked && number < range.last && "rounded-b-none"
                  )}
                >
                  <span className="pt-[0.3em] font-sans text-sm leading-none tabular-nums text-muted-foreground md:pt-[0.45em]">
                    {number}
                  </span>
                  <span className={cn("text-pretty", notes.length > 0 && "pr-8")}>
                    <span
                      className={cn(colour && "marked")}
                      style={colour ? ({ "--mark": inkOf(colour) } as CSSProperties) : undefined}
                    >
                      {verse}
                    </span>
                    {colour && <span className="sr-only">, highlighted</span>}
                  </span>
                </button>
                {notes.map(({ id, reference: r }, i) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={`Note on ${nameOf(r)}`}
                    onClick={() => note(id, r.first)}
                    className="absolute -right-1 flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-foreground/5"
                    style={{ bottom: `${i * 2.5}rem` }}
                  >
                    <NotebookPen className="h-5 w-5" aria-hidden="true" />
                  </button>
                ))}
              </li>
            )
          );
        })}
      </ol>
      {range && (
        <Picked
          chapters={chapters}
          reference={{ ...reference, ...range }}
          version={version}
          marks={here}
          onPaint={(colour) => {
            // Done with them, so the colour can be seen for what it is.
            if (change((now) => paint(now, { ...reference, ...range }, colour))) setRange(null);
          }}
          onNote={() => {
            const passage = { ...reference, ...range };
            note(noteFor(here.notes, range)?.id ?? noteId(passage), range.first);
          }}
          onClear={() => setRange(null)}
        />
      )}
      <NoteDialog
        id={noting}
        quote={noted ? readPassage(chapters, noted, version.id)?.text : undefined}
        onClose={() => {
          setNoting(null);
          setRange(null);
        }}
        returnTo={returnTo}
      />
    </>
  );
};

const Turn = ({ to, step }: { to: Reference | undefined; step: 1 | -1 }) =>
  to ? (
    <Link
      to={addressOf(to)}
      rel={step === 1 ? "next" : "prev"}
      className={cn(
        "group flex min-w-0 items-center gap-2 rounded-xl py-3 font-confession text-xl",
        step === 1 && "ml-auto text-right"
      )}
    >
      {step === -1 && (
        <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <span className="sr-only">{step === 1 ? "Next, " : "Back to "}</span>
      <span className="underline-offset-4 group-hover:underline">{nameOf(to)}</span>
      {step === 1 && (
        <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
    </Link>
  ) : null;

/** Which Bible to read. It's remembered. */
const VersionMenu = ({
  version,
  onChange,
}: {
  version: Version;
  onChange: (version: Version) => void;
}) => {
  const [more, setMore] = useState<Version[] | "asking" | "failed">(hasYouVersion ? "asking" : []);
  const find = async () => {
    if (Array.isArray(more)) return;
    setMore("asking");
    try {
      setMore((await readLent()).map((lent) => lent.version));
    } catch {
      setMore("failed");
    }
  };

  return (
    <DropdownMenu onOpenChange={(open) => open && void find()}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={`Version, ${version.name}`} className="pr-3">
          {version.short}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={12}
        className="max-h-[--radix-dropdown-menu-content-available-height] max-w-[--radix-dropdown-menu-content-available-width] overflow-y-auto"
      >
        <DropdownMenuRadioGroup
          value={version.id}
          onValueChange={(id) => onChange(findVersion(id))}
        >
          {[...VERSIONS, ...(Array.isArray(more) ? more : [])].map(({ id, name, about }) => (
            <DropdownMenuRadioItem key={id} value={id}>
              <span>
                <span className="block font-medium">{name}</span>
                <span className="block text-sm text-muted-foreground">{about}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {!Array.isArray(more) && (
          <DropdownMenuItem disabled className="pl-8">
            {more === "asking" ? "Finding more…" : "Go online for more versions"}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const Chapter = ({ reference }: { reference: Reference }) => {
  const { book, chapter } = reference;
  const name = nameOf(reference);
  const [version, setVersion] = useState(() => findVersion(readSetting("version")));
  const { answer, retry } = useChapter(reference, version);
  const ready = !!answer && answer !== "missing";
  useTitle(name);
  // Only once it's there to read.
  useEffect(() => {
    if (ready) writeSetting("reading", `${book.slug}-${chapter}`);
  }, [ready, book, chapter]);

  return (
    <div className="mx-auto max-w-[42rem]">
      <PageHeader
        title={name}
        backTo={{ href: `/bible?book=${book.slug}`, label: "Bible" }}
        choice={
          <VersionMenu
            version={version}
            onChange={(next) => {
              setVersion(next);
              writeSetting("version", next.id);
            }}
          />
        }
      />
      {answer === "missing" ? (
        <p role="status" className="text-lg text-muted-foreground">
          The {version.short} doesn’t have {name} here. Choose another version above.
        </p>
      ) : answer ? (
        <div className="-mt-4">
          <Verses
            key={version.id}
            chapters={answer.chapters}
            reference={reference}
            version={version}
          />
          <nav
            aria-label="Chapters"
            className="mt-12 flex flex-wrap justify-between gap-x-6 border-t border-foreground/10 pt-4"
          >
            <Turn to={neighbour(reference, -1)} step={-1} />
            <Turn to={neighbour(reference, 1)} step={1} />
          </nav>
          <p className="mt-6 pb-20 text-sm text-muted-foreground md:pb-10">
            From{/^The /.test(version.name) ? "" : " the"}{" "}
            <a
              href={version.home}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm underline underline-offset-4"
            >
              {version.name}
            </a>
            {answer.credit ? `, through YouVersion. ${answer.credit}` : ", which is public domain."}
          </p>
        </div>
      ) : answer === null ? (
        <div role="status">
          <p className="text-lg text-muted-foreground">
            Couldn’t get {name}. Check your connection and try again.
          </p>
          <Button className="mt-4" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : (
        <p role="status" className="min-h-dvh text-lg text-muted-foreground">
          Opening {name}…
        </p>
      )}
    </div>
  );
};

/** One chapter of the Bible. */
const Reader = () => {
  const params = useParams();
  const [search] = useSearchParams();
  const book = findBySlug(params.book);
  const chapter = /^\d{1,3}$/.test(params.chapter ?? "") ? Number(params.chapter) : 0;
  if (!book || chapter < 1 || chapter > book.chapters) return <NotFound />;
  return (
    <Chapter key={`${book.slug}-${chapter}-${search.get("v")}`} reference={{ book, chapter }} />
  );
};

export default Reader;
