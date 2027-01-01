import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, X } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Glass } from "@/components/Glass";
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
import { useTitle } from "@/hooks/use-title";
import {
  addressOf,
  findBySlug,
  nameOf,
  neighbour,
  readPassage,
  titleAndVerse,
  type Chapters,
  type Reference,
} from "@/lib/bible";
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

/** What to do with the verses that are picked, in reach of a thumb. */
const Picked = ({
  chapters,
  reference,
  version,
  onClear,
}: {
  chapters: Chapters;
  reference: Reference;
  version: Version;
  onClear: () => void;
}) => {
  const passage = readPassage(chapters, reference, version.id);
  return (
    passage && (
      <div className="fixed inset-x-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom)-0.5rem)+4.75rem)] isolate z-40 mx-auto flex max-w-md items-center justify-between gap-2 py-1.5 pl-5 pr-2 duration-200 animate-in slide-in-from-bottom-3 md:bottom-6">
        <Glass />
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
    )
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
      <ol className="-mx-3 font-confession text-[1.3125rem] leading-[1.6] md:text-2xl md:leading-[1.65]">
        {verses.map((text, i) => {
          const number = i + 1;
          const verse = titleAndVerse(text)[1];
          const picked = !!range && number >= range.first && number <= range.last;
          return (
            verse && (
              <li key={number} ref={number === asked ? start : undefined}>
                <button
                  type="button"
                  aria-pressed={picked}
                  onClick={() => setRange(pick(range, number))}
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
                  <span className="text-pretty">{verse}</span>
                </button>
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
          onClear={() => setRange(null)}
        />
      )}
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
