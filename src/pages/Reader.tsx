import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpenText, Check, ChevronDown, ChevronLeft, ChevronRight, NotebookPen, Search, X } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { NoteDialog } from "@/components/NoteDialog";
import { PageStyleMenu } from "@/components/PageStyleMenu";
import { Scripture, type Range } from "@/components/Scripture";
import { ShareActions } from "@/components/ShareActions";
import { StudySheet } from "@/components/StudySheet";
import { VersionMenu } from "@/components/VersionMenu";
import { Button } from "@/components/ui/button";
import { useChapter } from "@/hooks/use-bible";
import { useMarks } from "@/hooks/use-marks";
import { useScrollState } from "@/hooks/use-scroll-state";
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
import { readPageStyle, writePageStyle, type PageStyle } from "@/lib/display";
import { layOut, notesIn as footnotesIn, type Mark } from "@/lib/layout";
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
import { findVersion, type Version } from "@/lib/versions";
import NotFound from "./NotFound";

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
  onStudy,
  onClear,
}: {
  chapters: Chapters;
  reference: Reference & Range;
  version: Version;
  marks: ChapterMarks;
  onPaint: (colour: Colour | "") => void;
  onNote: () => void;
  onStudy: () => void;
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
      className="glass glass-thick fixed inset-x-3 bottom-[--tabs-at] z-40 mx-auto max-w-md rounded-[1.75rem] p-3 duration-200 animate-in slide-in-from-bottom-4 md:bottom-6"
    >
      <div className="flex items-center justify-between gap-2 pl-2">
        <p role="status" className="min-w-0 truncate text-lg font-semibold">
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
        <p className="line-clamp-2 break-words px-2 pb-1 text-muted-foreground">{note.note}</p>
      )}
      <div role="group" aria-label="Highlight" className="my-1 flex justify-between">
        {(Object.keys(COLOURS) as Colour[]).map((colour) => (
          <button
            key={colour}
            type="button"
            aria-label={colour[0].toUpperCase() + colour.slice(1)}
            aria-pressed={colour === current}
            // Once more takes it off.
            onClick={() => onPaint(colour === current ? "" : colour)}
            className="flex h-12 flex-1 items-center justify-center rounded-full"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-foreground/10 transition-transform active:scale-90"
              style={{ background: inkOf(colour) }}
            >
              {colour === current && <Check className="h-5 w-5" aria-hidden="true" />}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        <Button
          variant="soft"
          onClick={onNote}
          aria-label={note ? "Edit note" : undefined}
          className="flex-1"
        >
          <NotebookPen />
          Note
        </Button>
        <Button onClick={onStudy} className="flex-1">
          <BookOpenText />
          Study
        </Button>
      </div>
    </div>
  );
};

const Page = ({
  chapters,
  marks: layout,
  reference,
  version,
  style,
}: {
  chapters: Chapters;
  marks: Mark[];
  reference: Reference;
  version: Version;
  style: PageStyle;
}) => {
  const verses = chapters[reference.chapter - 1];
  const [params] = useSearchParams();
  const [range, setRange] = useState(() => parseRange(params.get("v"), verses.length));
  const [asked] = useState(range?.first);
  const { marks, change } = useMarks();
  const here = useMemo(() => marksOf(marks, reference), [marks, reference]);
  const [noting, setNoting] = useState<string | null>(null);
  const [studying, setStudying] = useState<number | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const numberOf = (verse: number) =>
    page.current?.querySelector<HTMLElement>(`[data-verse="${verse}"]`) ?? null;
  /** Goes back to the verse, since what was pressed may have gone. */
  const returnTo = useRef<HTMLElement | null>(null);
  const note = (id: string, first: number) => {
    returnTo.current = numberOf(first);
    setNoting(id);
  };
  const noted = noting ? parsePassageId(noting) : null;
  const [title] = titleAndVerse(verses[0]);
  const blocks = useMemo(
    () =>
      layOut(
        verses.map((verse) => titleAndVerse(verse)[1]),
        layout,
        { listed: style.listed, extras: style.extras }
      ),
    [verses, layout, style.listed, style.extras]
  );
  const footnotes = useMemo(() => footnotesIn(blocks), [blocks]);

  // Someone who came for a verse is taken to it, after the page has gone to its top.
  useEffect(() => {
    if (!asked) return;
    const frame = requestAnimationFrame(() =>
      page.current?.querySelector(`[data-verse="${asked}"]`)?.scrollIntoView({ block: "center" })
    );
    return () => cancelAnimationFrame(frame);
  }, [asked]);

  useEffect(() => {
    const clear = (e: KeyboardEvent) => {
      // Escape also closes a menu or a dialog, which comes first.
      if (e.key === "Escape" && !e.defaultPrevented) setRange(null);
    };
    addEventListener("keydown", clear);
    return () => removeEventListener("keydown", clear);
  }, []);

  // The bar at the bottom makes room for what can be done with them.
  const picking = range !== null;
  useEffect(() => {
    document.documentElement.toggleAttribute("data-picking", picking);
    return () => document.documentElement.removeAttribute("data-picking");
  }, [picking]);

  return (
    <div ref={page}>
      {title && (
        <p className="mb-6 font-scripture text-lg italic leading-relaxed text-muted-foreground">
          {title}
        </p>
      )}
      <Scripture
        blocks={blocks}
        reference={reference}
        style={style}
        range={range}
        colours={here.colours}
        notes={here.notes}
        onPick={(verse) => setRange(pick(range, verse))}
        onNote={({ id, reference: { first } }) => note(id, first)}
      />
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
          onStudy={() => setStudying(range.first)}
          onClear={() => setRange(null)}
        />
      )}
      <StudySheet
        verse={studying}
        chapters={chapters}
        reference={reference}
        version={version}
        notes={footnotes}
        onVerse={(verse) => {
          setStudying(verse);
          setRange({ first: verse, last: verse });
          numberOf(verse)?.scrollIntoView({ block: "center" });
        }}
        onClose={() => setStudying(null)}
      />
      <NoteDialog
        id={noting}
        quote={noted ? readPassage(chapters, noted, version.id)?.text : undefined}
        onClose={() => {
          setNoting(null);
          setRange(null);
        }}
        returnTo={returnTo}
      />
    </div>
  );
};

const Turn = ({ to, step }: { to: Reference | undefined; step: 1 | -1 }) =>
  to ? (
    <Link
      to={addressOf(to)}
      rel={step === 1 ? "next" : "prev"}
      className={cn(
        "flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-surface px-4 font-medium transition-colors hover:bg-accent",
        step === 1 && "justify-end text-right"
      )}
    >
      {step === -1 && <ChevronLeft className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
      <span>
        <span className="sr-only">{step === 1 ? "Next, " : "Back to "}</span>
        {nameOf(to)}
      </span>
      {step === 1 && <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
    </Link>
  ) : (
    <span className="flex-1" />
  );

const Chapter = ({ reference }: { reference: Reference }) => {
  const { book, chapter } = reference;
  const name = nameOf(reference);
  const navigate = useNavigate();
  const [version, setVersion] = useState(() => findVersion(readSetting("version")));
  const [style, setStyle] = useState(readPageStyle);
  const { answer, retry } = useChapter(reference, version);
  const { down } = useScrollState();
  const ready = !!answer && answer !== "missing";
  const before = neighbour(reference, -1);
  const after = neighbour(reference, 1);
  useTitle(name);
  // Only once it's there to read.
  useEffect(() => {
    if (ready) writeSetting("reading", `${book.slug}-${chapter}`);
  }, [ready, book, chapter]);

  // The arrows turn the page, unless they're moving through something else.
  useEffect(() => {
    const turn = (e: KeyboardEvent) => {
      const to = e.key === "ArrowLeft" ? before : e.key === "ArrowRight" ? after : undefined;
      const busy = (e.target as HTMLElement).closest?.("input, textarea, [role=dialog], [role=menu], [role=tablist]");
      if (to && !busy && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey) {
        navigate(addressOf(to));
      }
    };
    addEventListener("keydown", turn);
    return () => removeEventListener("keydown", turn);
  }, [before, after, navigate]);

  return (
    <div className="mx-auto max-w-[41rem]">
      {/* On a phone this is in place of the app's own bar, and gets out of the way the same. */}
      <div
        className={cn(
          "sticky top-0 z-30 -mx-5 bg-background/95 px-4 pt-[env(safe-area-inset-top)] transition-transform duration-300 ease-out motion-reduce:transition-none md:top-[--header] md:mx-0 md:bg-background md:px-0",
          down && "max-md:[&:not(:focus-within)]:-translate-y-full"
        )}
      >
        {/* How far down the page they are, in browsers that can follow a scroll by themselves. */}
        <div aria-hidden="true" className="read-so-far absolute inset-x-0 bottom-0 hidden h-0.5 origin-left bg-primary" />
        <div className="flex h-16 items-center gap-2">
          <Button asChild variant="soft" className="min-w-0 gap-1 pl-4 pr-3">
            <Link to={`/bible?book=${book.slug}`} aria-label={`${name}, choose another chapter`}>
              <span className="truncate">{name}</span>
              <ChevronDown className="!h-4 !w-4 text-muted-foreground" />
            </Link>
          </Button>
          <VersionMenu
            version={version}
            onChange={(next) => {
              setVersion(next);
              writeSetting("version", next.id);
            }}
          />
          <div className="-mr-1.5 ml-auto flex">
            <PageStyleMenu
              style={style}
              onChange={(next) => {
                setStyle(next);
                writePageStyle(next);
              }}
            />
            <Button asChild variant="ghost" size="icon" aria-label="Search the Bible">
              <Link to="/bible/search">
                <Search />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <h1 className="mb-8 mt-6 md:mb-10 md:mt-10">
        <span className="block text-xl font-semibold text-muted-foreground">{book.name}</span>{" "}
        <span className="block font-scripture text-7xl leading-none tracking-[-0.03em] md:text-8xl">
          {chapter}
        </span>
      </h1>

      {answer === "missing" ? (
        <p role="status" className="text-lg text-muted-foreground">
          The {version.short} doesn’t have {name} here. Choose another version above.
        </p>
      ) : answer ? (
        <>
          <Page
            key={version.id}
            chapters={answer.chapters}
            marks={answer.marks}
            reference={reference}
            version={version}
            style={style}
          />
          <nav aria-label="Chapters" className="mt-12 flex gap-3">
            <Turn to={before} step={-1} />
            <Turn to={after} step={1} />
          </nav>
          <p className="mt-8 pb-10 text-sm leading-relaxed text-muted-foreground">
            From{/^The /.test(version.name) ? "" : " the"}{" "}
            <a href={version.home} target="_blank" rel="noreferrer" className="link">
              {version.name}
            </a>
            {answer.credit ? `, through YouVersion. ${answer.credit}` : ", which is public domain."}
            {style.extras &&
              !answer.credit &&
              version.id !== "bsb" &&
              " The headings are the Berean Standard Bible’s."}
          </p>
        </>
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
