import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { VerseLink } from "@/components/VerseLink";
import { useBook, usePassages } from "@/hooks/use-bible";
import { nameOf, passageId, readPassage, titleAndVerse, type Chapters, type Reference } from "@/lib/bible";
import type { Note } from "@/lib/layout";
import { useEntries, useEntry, useRelated, useWords, versesOf } from "@/lib/study";
import { cn } from "@/lib/utils";
import { VERSIONS, type Version, type VersionId } from "@/lib/versions";
import { borrowChapter, hasYouVersion, readLent, type Borrowed } from "@/lib/youversion";

const PAGE = 20;

const Quiet = ({ children }: { children: ReactNode }) => (
  <p role="status" className="py-2 text-muted-foreground">
    {children}
  </p>
);
const OFFLINE = "Couldn’t get this. Check your connection and try again.";

const Credit = ({ children }: { children: ReactNode }) => (
  <p className="mt-8 border-t pt-4 text-sm text-muted-foreground">{children}</p>
);

/** A long list of passages, some at a time. */
const Passages = ({
  references,
  version,
  onOpen,
}: {
  references: Reference[];
  version: VersionId;
  onOpen: () => void;
}) => {
  const [limit, setLimit] = useState(PAGE);
  const shown = useMemo(
    () => references.slice(0, limit).map((reference) => ({ reference, id: passageId(reference) })),
    [references, limit]
  );
  const ids = useMemo(() => shown.map(({ id }) => id), [shown]);
  const words = new Map(usePassages(ids, version).map(({ id, text }) => [id, text]));
  return (
    <>
      <ul>
        {shown.map(({ reference, id }, i) => (
          <li key={`${id} ${i}`}>
            <VerseLink reference={reference} text={words.get(id)} onOpen={onOpen} />
          </li>
        ))}
      </ul>
      {references.length > limit && (
        <Button variant="outline" className="mt-3" onClick={() => setLimit(limit + PAGE)}>
          Show more
        </Button>
      )}
    </>
  );
};

interface TabProps {
  reference: Reference & { first: number };
  /** One that comes with the app, for quoting other passages in. */
  quoted: VersionId;
  onOpen: () => void;
}

const Related = ({ reference, quoted, onOpen }: TabProps) => {
  const related = useRelated(reference, reference.first);
  // The same list each time, until it's for another verse.
  const key = related?.map(passageId).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const references = useMemo(() => related ?? [], [key]);
  if (related === undefined) return <Quiet>Finding passages…</Quiet>;
  if (related === null) return <Quiet>{OFFLINE}</Quiet>;
  if (!references.length) return <Quiet>Nothing is listed for this verse.</Quiet>;
  return (
    <>
      <Passages references={references} version={quoted} onOpen={onOpen} />
      <Credit>
        Cross-references from{" "}
        <a href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noreferrer" className="link">
          OpenBible.info
        </a>{" "}
        (CC BY).
      </Credit>
    </>
  );
};

const languageOf = (number: string) => (number.startsWith("H") ? "Hebrew" : "Greek");

/** One Hebrew or Greek word: what it means, and everywhere it's used. */
const WordPage = ({ number, quoted, onOpen }: { number: string } & Omit<TabProps, "reference">) => {
  const entry = useEntry(number);
  const references = useMemo(() => (entry ? versesOf(entry) : []), [entry]);
  if (entry === undefined) return <Quiet>Opening…</Quiet>;
  if (entry === null) return <Quiet>{OFFLINE}</Quiet>;
  const count = references.length;
  return (
    <>
      <p lang={number.startsWith("H") ? "he" : "el"} className="font-scripture text-5xl leading-tight">
        <bdi>{entry.lemma}</bdi>
      </p>
      <p className="mt-1 text-lg text-muted-foreground">
        {entry.say}, {languageOf(number)} {number}
      </p>
      <p className="mt-5 text-lg leading-relaxed">{entry.means}</p>
      {entry.from && <p className="mt-2 text-muted-foreground">Origin: {entry.from}</p>}
      <h3 className="mt-7 font-semibold">In the King James Version</h3>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {entry.as.map(([word, times]) => (
          <li key={word}>
            {word} <span className="tabular-nums text-muted-foreground">{times}</span>
          </li>
        ))}
      </ul>
      <h3 className="mb-1 mt-7 font-semibold">
        {count === 1 ? "The one verse it’s in" : `All ${count.toLocaleString("en-GB")} verses it’s in`}
      </h3>
      <Passages references={references} version={quoted} onOpen={onOpen} />
    </>
  );
};

const Words = ({ reference, quoted, onOpen }: TabProps) => {
  const words = useWords(reference, reference.first);
  const [chosen, setChosen] = useState<string | null>(null);
  const entries = useEntries(words?.flatMap(({ numbers }) => numbers) ?? []);
  const top = useRef<HTMLDivElement>(null);
  const choose = (number: string | null) => {
    setChosen(number);
    top.current?.closest("[data-scrolls]")?.scrollTo(0, 0);
  };

  if (words === undefined) return <Quiet>Finding the words…</Quiet>;
  if (words === null) return <Quiet>{OFFLINE}</Quiet>;
  if (!words.length) return <Quiet>There are no notes on the words of this verse.</Quiet>;
  return (
    <div ref={top}>
      {chosen ? (
        <>
          <Button variant="ghost" className="-ml-3 mb-2 px-3" onClick={() => choose(null)}>
            <ArrowLeft />
            All the words
          </Button>
          <WordPage key={chosen} number={chosen} quoted={quoted} onOpen={onOpen} />
        </>
      ) : (
        <>
          <p className="mb-2 text-muted-foreground">
            The {languageOf(words[0].numbers[0])} behind the words of the King James Version.
          </p>
          <ul>
            {words.flatMap(({ text, numbers }, i) =>
              numbers.map((number) => {
                const entry = entries[number];
                return (
                  <li key={`${i} ${number}`}>
                    <button
                      type="button"
                      onClick={() => choose(number)}
                      className="-mx-3 flex w-[calc(100%+24px)] items-baseline justify-between gap-4 rounded-xl px-3 py-2.5 text-left hover:bg-accent/70"
                    >
                      <span className="min-w-0">
                        <span className="font-scripture text-lg">{text}</span>
                        {entry && (
                          <span className="line-clamp-1 text-sm text-muted-foreground">
                            {entry.means}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-right">
                        <bdi lang={number.startsWith("H") ? "he" : "el"} className="font-scripture text-lg">
                          {entry?.lemma}
                        </bdi>
                        <span className="block text-sm text-muted-foreground">{entry?.say}</span>
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </>
      )}
      <Credit>
        Strong’s numbers and dictionary, from{" "}
        <a href="https://github.com/openscriptures/strongs" target="_blank" rel="noreferrer" className="link">
          Open Scriptures
        </a>{" "}
        (CC BY-SA).
      </Credit>
    </div>
  );
};

const Compared = ({
  version,
  text,
  credit,
  current,
}: {
  version: Version;
  text: string | null | undefined;
  credit?: string;
  current: boolean;
}) => (
  <li className="py-4">
    <p className="font-semibold">
      {version.name}
      {current && <span className="ml-2 font-normal text-muted-foreground">Reading now</span>}
    </p>
    <p className="mt-1 font-scripture text-lg leading-relaxed">
      {text ?? (
        <span className="font-sans text-base text-muted-foreground">
          {text === undefined ? "Opening…" : "It doesn’t have this verse here."}
        </span>
      )}
    </p>
    {credit && <p className="mt-2 text-xs leading-snug text-muted-foreground">{credit}</p>}
  </li>
);

const wordsIn = (chapters: Chapters, { chapter, first }: TabProps["reference"]) =>
  titleAndVerse(chapters[chapter - 1]?.[first - 1] ?? "")[1] || null;

const OwnVersion = ({ version, reference, current }: {
  version: (typeof VERSIONS)[number];
  reference: TabProps["reference"];
  current: boolean;
}) => {
  const chapters = useBook(reference.book, version.id);
  return <Compared version={version} current={current} text={chapters && wordsIn(chapters, reference)} />;
};

const LentVersion = ({ version, reference, current }: {
  version: Version;
  reference: TabProps["reference"];
  current: boolean;
}) => {
  const { book, chapter } = reference;
  const [answer, setAnswer] = useState<Borrowed | null>();
  useEffect(() => {
    let now = true;
    setAnswer(undefined);
    borrowChapter(version, { book, chapter }).then(
      (found) => now && setAnswer(found),
      () => now && setAnswer(null)
    );
    return () => {
      now = false;
    };
  }, [version, book, chapter]);
  const here = answer && answer !== "missing" ? answer : null;
  return (
    <Compared
      version={version}
      current={current}
      credit={here?.credit}
      text={answer === undefined ? undefined : here && wordsIn(here.chapters, reference)}
    />
  );
};

const Compare = ({ reference, reading }: TabProps & { reading: Version }) => {
  const [lent, setLent] = useState<Version[]>([]);
  useEffect(() => {
    if (hasYouVersion) readLent().then(setLent, () => {});
  }, []);
  return (
    <ul className="divide-y">
      {VERSIONS.map((version) => (
        <OwnVersion
          key={version.id}
          version={version}
          reference={reference}
          current={version.id === reading.id}
        />
      ))}
      {lent.map((version) => (
        <LentVersion
          key={version.id}
          version={version}
          reference={reference}
          current={version.id === reading.id}
        />
      ))}
    </ul>
  );
};

const TABS = [
  { id: "related", label: "Related" },
  { id: "words", label: "Words" },
  { id: "compare", label: "Compare" },
  { id: "notes", label: "Footnotes" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Everything there is to go deeper into a verse with. */
export const StudySheet = ({
  verse,
  chapters,
  reference,
  version,
  notes,
  onVerse,
  onClose,
}: {
  /** Open while there's one. */
  verse: number | null;
  chapters: Chapters;
  reference: Reference;
  version: Version;
  notes: Note[];
  onVerse: (verse: number) => void;
  onClose: () => void;
}) => {
  const [tab, setTab] = useState<Tab>("related");
  // Kept while it closes, so the words don't go before the sheet does.
  const [shown, setShown] = useState(verse ?? 1);
  if (verse && verse !== shown) setShown(verse);

  const at = { ...reference, first: shown, last: shown };
  const words = readPassage(chapters, at, version.id)?.text;
  const here = notes.filter((note) => note.verse === shown);
  const quoted = (VERSIONS.find(({ id }) => id === version.id) ?? VERSIONS[0]).id;
  const verses = chapters[reference.chapter - 1];
  const step = (by: 1 | -1) => {
    let next = shown + by;
    // Past any that this version leaves out.
    while (verses[next - 1] === "") next += by;
    return next >= 1 && next <= verses.length ? next : undefined;
  };
  const [before, after] = [step(-1), step(1)];
  const tabs = TABS.filter(({ id }) => id !== "notes" || here.length > 0);
  const open = tabs.some(({ id }) => id === tab) ? tab : "related";
  const props = { reference: at, quoted, onOpen: onClose };

  return (
    <Sheet
      open={verse !== null}
      onClose={onClose}
      onCloseAutoFocus={(e) => {
        // Back to the verse it ended on.
        e.preventDefault();
        document.querySelector<HTMLElement>(`[data-verse="${shown}"]`)?.focus({ preventScroll: true });
      }}
      title={
        <span className="-ml-2.5 flex items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Verse before"
            tip={false}
            disabled={!before}
            onClick={() => before && onVerse(before)}
          >
            <ChevronLeft />
          </Button>
          <span aria-live="polite" className="min-w-0 truncate">
            {nameOf(at)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Verse after"
            tip={false}
            disabled={!after}
            onClick={() => after && onVerse(after)}
          >
            <ChevronRight />
          </Button>
        </span>
      }
    >
      <div className="shrink-0 px-5 md:px-6">
        <p className="mt-1 line-clamp-3 font-scripture text-lg leading-relaxed">{words}</p>
        <div role="tablist" aria-label="Study" className="mt-4 flex gap-5 border-b">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`study-tab-${id}`}
              aria-selected={id === open}
              aria-controls="study-panel"
              onClick={() => setTab(id)}
              className={cn(
                "-mb-px h-11 border-b-2 font-medium",
                id === open
                  ? "border-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div
        role="tabpanel"
        id="study-panel"
        aria-labelledby={`study-tab-${open}`}
        tabIndex={0}
        data-scrolls
        key={`${open} ${shown}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-4 focus-visible:ring-inset md:px-6"
      >
        {open === "related" && <Related {...props} />}
        {open === "words" && <Words {...props} />}
        {open === "compare" && <Compare {...props} reading={version} />}
        {open === "notes" && (
          <ul className="space-y-4">
            {here.map(({ letter, text }) => (
              <li key={letter} className="flex gap-3 text-lg leading-relaxed">
                <span className="font-semibold text-primary">{letter}</span>
                {text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  );
};
