import type { BuiltInConfession } from "./types";
import { ANY_VERSION, findVersion, namesVersion, type VersionId } from "./versions";

/*
 * The whole Bible, for reading it and for using any verse by typing its reference. There's a
 * file for each book, fetched when it's needed. scripts/build-bible.mjs writes them for the
 * Berean Standard Bible, which the app uses everywhere unless someone picks another to read,
 * and scripts/build-version.mjs for the others.
 */

/** Each book, how many chapters it has, and what it's called for short. */
const BOOKS: [name: string, chapters: number, short: string][] = [
  ["Genesis", 50, "ge gn"],
  ["Exodus", 40, "ex"],
  ["Leviticus", 27, "lv"],
  ["Numbers", 36, "nm nb"],
  ["Deuteronomy", 34, "dt"],
  ["Joshua", 24, "jsh"],
  ["Judges", 21, "jdg jg"],
  ["Ruth", 4, "rt rth"],
  ["1 Samuel", 31, "sm"],
  ["2 Samuel", 24, "sm"],
  ["1 Kings", 22, "kgs kin"],
  ["2 Kings", 25, "kgs kin"],
  ["1 Chronicles", 29, "chr ch"],
  ["2 Chronicles", 36, "chr ch"],
  ["Ezra", 10, ""],
  ["Nehemiah", 13, "ne"],
  ["Esther", 10, "es"],
  ["Job", 42, "jb"],
  ["Psalm", 150, "ps psa pss psm psalms"],
  ["Proverbs", 31, "pr prv"],
  ["Ecclesiastes", 12, "ec qoheleth"],
  ["Song of Solomon", 8, "song songs sos ss"],
  ["Isaiah", 66, "is"],
  ["Jeremiah", 52, "je jr"],
  ["Lamentations", 5, "la"],
  ["Ezekiel", 48, "ez ezk"],
  ["Daniel", 12, "da dn"],
  ["Hosea", 14, "ho"],
  ["Joel", 3, "jl"],
  ["Amos", 9, "am"],
  ["Obadiah", 1, "ob"],
  ["Jonah", 4, "jnh"],
  ["Micah", 7, "mi mc"],
  ["Nahum", 3, "na"],
  ["Habakkuk", 3, "hb"],
  ["Zephaniah", 3, "zp"],
  ["Haggai", 2, "hg"],
  ["Zechariah", 14, "zc"],
  ["Malachi", 4, "ml"],
  ["Matthew", 28, "mt"],
  ["Mark", 16, "mk mrk"],
  ["Luke", 24, "lk"],
  ["John", 21, "jn jhn joh"],
  ["Acts", 28, "ac"],
  ["Romans", 16, "ro rm"],
  ["1 Corinthians", 16, "co"],
  ["2 Corinthians", 13, "co"],
  ["Galatians", 6, "ga"],
  ["Ephesians", 6, "ep"],
  ["Philippians", 4, "php phil pp"],
  ["Colossians", 4, "co col"],
  ["1 Thessalonians", 5, "th"],
  ["2 Thessalonians", 3, "th"],
  ["1 Timothy", 6, "ti tm"],
  ["2 Timothy", 4, "ti tm"],
  ["Titus", 3, "ti"],
  ["Philemon", 1, "phm pm"],
  ["Hebrews", 13, "he"],
  ["James", 5, "jas jm"],
  ["1 Peter", 5, "pt"],
  ["2 Peter", 3, "pt"],
  ["1 John", 5, "jn jhn joh"],
  ["2 John", 1, "jn jhn joh"],
  ["3 John", 1, "jn jhn joh"],
  ["Jude", 1, "jd"],
  ["Revelation", 22, "re rv revelations"],
];

export interface Book {
  name: string;
  /** What its file is called, and its part of an id. */
  slug: string;
  chapters: number;
}

/** "1", "2" or "3" for a book that comes in parts. */
const partOf = (name: string) => /^\d/.exec(name)?.[0] ?? "";

const books = BOOKS.map(([name, chapters, short]) => {
  const called = name.replace(/^\d /, "").toLowerCase();
  return {
    book: { name, chapters, slug: name.toLowerCase().replace(/ /g, "-") } as Book,
    part: partOf(name),
    called,
    short: short.split(" "),
  };
});
export const allBooks = books.map(({ book }) => book);
const bySlug = new Map(allBooks.map((book) => [book.slug, book]));

/** How many letters would have to change to turn one word into another. */
const distance = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, swap));
    }
    row = next;
  }
  return row[b.length];
};

/** Long enough that a slip or two still leaves no doubt. */
const MISSPELLABLE = 6;

const findBook = (part: string, typed: string): Book | undefined => {
  const here = books.filter((b) => b.part === part);
  const word = typed === "song of songs" ? "song" : typed;
  const found =
    here.find((b) => b.called === word) ??
    here.find((b) => b.short.includes(word)) ??
    (word.length > 1 ? here.find((b) => b.called.startsWith(word)) : undefined) ??
    (word.length >= MISSPELLABLE
      ? here
          .map((b) => ({ ...b, off: distance(b.called, word) }))
          .sort((a, b) => a.off - b.off)
          .find((b) => b.off <= 2)
      : undefined);
  return found?.book;
};

export interface Reference {
  book: Book;
  chapter: number;
  /** Left out for a whole chapter. */
  first?: number;
  last?: number;
}

const PARTS: Record<string, string> = {
  first: "1", "1st": "1", i: "1",
  second: "2", "2nd": "2", ii: "2",
  third: "3", "3rd": "3", iii: "3",
};
const REFERENCE = new RegExp(
  [
    /^(?:([123])\s*|(1st|2nd|3rd|first|second|third|i{1,3})\s+)?/, // which part
    /([a-z][a-z ]*?)\s*/, // the book
    /(\d{1,3})/, // the chapter
    /(?:\s*(?:[:,\s]|v(?:erses?|v|s)?\b\s*|v(?=\d))\s*(\d{1,3})(?:\s*(?:-|to)\s*(\d{1,3}))?)?/, // verses
    new RegExp(`[\\s:-]*(?:${ANY_VERSION.toLowerCase()})?$`), // they may still be typing
  ]
    .map(({ source }) => source)
    .join("")
);

/** What someone means by "John 3:16", "ps 91" or "1 cor 13 4-7", if it's a reference at all. */
export const parseReference = (typed: string): Reference | null => {
  const tidy = typed
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/(\d)\.(?=\d)/g, "$1:")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const [, digit, ordinal, name, chapter, first, last] = REFERENCE.exec(tidy) ?? [];
  if (!name) return null;
  const book = findBook(digit ?? PARTS[ordinal] ?? "", name.trim());
  if (!book) return null;
  // "Jude 24" is a verse, since there's only the one chapter.
  if (book.chapters === 1 && !first && Number(chapter) > 1) {
    return { book, chapter: 1, first: Number(chapter), last: Number(chapter) };
  }
  if (!first) return { book, chapter: Number(chapter) };
  const [from, to] = [Number(first), Number(last ?? first)];
  // While they type "4-17", it's "4-1" for a moment.
  return { book, chapter: Number(chapter), first: from, last: Math.max(from, to) };
};

export const nameOf = ({ book, chapter, first, last }: Reference) =>
  `${book.name} ${chapter}${first ? `:${first}` : ""}${last && last !== first ? `-${last}` : ""}`;

/**
 * "john-3:16". The colon keeps it apart from the ids in verses.json, where a passage is
 * sometimes only part of its verse.
 */
const idOf = (reference: Reference) =>
  nameOf(reference).toLowerCase().replace(/ /g, "-");

export const parsePassageId = (id: string): Reference | null => {
  const [, slug, chapter, first, last = first] =
    /^([a-z0-9-]+)-(\d+):(\d+)(?:-(\d+))?$/.exec(id) ?? [];
  const book = bySlug.get(slug);
  return book
    ? { book, chapter: Number(chapter), first: Number(first), last: Number(last) }
    : null;
};

/**
 * A book's chapters, each a list of verses. One that this Bible leaves out is "". A psalm's
 * title is on a line of its own before its first verse.
 */
export type Chapters = string[][];

/** A verse, apart from the psalm's title if it has one. */
export const titleAndVerse = (text: string): [title: string, verse: string] => {
  const end = text.indexOf("\n");
  return [text.slice(0, Math.max(0, end)), text.slice(end + 1)];
};

/**
 * Changes only what any quotation would: a passage that starts or stops inside a sentence
 * gets its capital letter and full stop, and a quotation mark that opens or closes outside
 * it is matched. build-verses.mjs does the same.
 */
const quote = (words: string) => {
  let text = words.replace(/[,;:—]$/, "").replace(/([^.!?”’])$/, "$1.");
  text = text.replace(/^([“‘]*)(\p{Ll})/u, (_, marks, letter) => marks + letter.toUpperCase());
  let open = false;
  for (const mark of text.match(/[“”]/g) ?? []) {
    // One that opens again is a new paragraph of the same speech.
    if (mark === "“") open = true;
    else if (open) open = false;
    else text = `“${text}`;
  }
  return open ? `${text}”` : text;
};

/** Takes out the pause in a psalm, and not the town that someone "took" or came "from". */
const withoutSelah = (words: string) =>
  words.replace(/(\b(?:took|from))?\s*\bSelah\b[.:—]?/g, (found, town) => (town ? found : ""));

/** Undefined if there's no such verse. */
export const readPassage = (
  chapters: Chapters,
  reference: Reference,
  version = "bsb"
): BuiltInConfession | undefined => {
  const { chapter, first = 1, last = first } = reference;
  const verses = chapters[chapter - 1] ?? [];
  // Nobody says "Selah" or a title when they quote a psalm.
  const words = withoutSelah(
    verses
      .slice(first - 1, last)
      .flatMap((verse) => titleAndVerse(verse)[1] || [])
      .join(" ")
  ).replace(/— /g, "—");
  if (!words || first < 1 || last > verses.length) return undefined;
  return {
    id: idOf({ ...reference, first, last }),
    text: quote(words),
    scripture: `${nameOf({ ...reference, first, last })} ${findVersion(version).short}`,
    category: "faith",
    moods: [],
  };
};

const count = (n: number, of: string) => `${n} ${of}${n === 1 ? "" : "s"}`;

/** Why there's nothing at a reference, for someone who asked for it. */
export const whyMissing = (chapters: Chapters, reference: Reference) => {
  const { book, chapter, first = 1, last = first } = reference;
  const verses = chapters[chapter - 1];
  if (!verses) return `${book.name} has ${count(chapters.length, "chapter")}.`;
  return first >= 1 && last <= verses.length
    ? `The Berean Standard Bible leaves out ${nameOf(reference)}.`
    : `${book.name} ${chapter} has ${count(verses.length, "verse")}.`;
};

/** Each verse of a chapter on its own. */
export const readChapter = (chapters: Chapters, reference: Reference) =>
  (chapters[reference.chapter - 1] ?? []).flatMap(
    (_, i) => readPassage(chapters, { ...reference, first: i + 1, last: i + 1 }) ?? []
  );

/** Where a chapter is read, with some of its verses picked out if they're given. */
export const addressOf = ({ book, chapter, first, last }: Reference) => {
  const verses = first ? `?v=${first}${last && last !== first ? `-${last}` : ""}` : "";
  return `/bible/${book.slug}/${chapter}${verses}`;
};

/** Where a passage is in the Bible. Undefined for a confession that draws on several. */
export const placeOf = (scripture: string) => {
  const reference = namesVersion(scripture) ? parseReference(scripture) : null;
  return reference ? addressOf(reference) : undefined;
};

/** A place as one number, such as 43003016 for John 3:16. It's how public/study has them. */
export const fromNumber = (n: number): Reference & { first: number } => ({
  book: allBooks[Math.floor(n / 1e6) - 1],
  chapter: Math.floor(n / 1e3) % 1e3,
  first: n % 1e3,
});

/** The id of a passage, for usePassages. */
export const passageId = (reference: Reference) => idOf({ first: 1, ...reference });

export const findBySlug = (slug = "") => bySlug.get(slug);

/** The chapter before or after, which can be in the next book. */
export const neighbour = ({ book, chapter }: Reference, step: 1 | -1): Reference | undefined => {
  const next = chapter + step;
  if (next >= 1 && next <= book.chapters) return { book, chapter: next };
  const other = allBooks[allBooks.indexOf(book) + step];
  return other && { book: other, chapter: step === 1 ? 1 : other.chapters };
};

/** The books fetched so far, such as "bsb/john". One that couldn't be is null. */
type Shelf = ReadonlyMap<string, Chapters | null>;
let shelf: Shelf = new Map();
const loading = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

export const getShelf = () => shelf;

export const subscribeToShelf = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const put = (key: string, chapters: Chapters | null) => {
  shelf = new Map(shelf).set(key, chapters);
  listeners.forEach((listener) => listener());
};

export const onShelf = (slug: string, version: VersionId = "bsb") => `${version}/${slug}`;

/** Fetches a book, unless it's here. After a failure it can be asked for again. */
export const loadBook = (slug: string, version?: VersionId): Promise<void> => {
  const key = onShelf(slug, version);
  if (shelf.get(key)) return Promise.resolve();
  const begun = loading.get(key);
  if (begun) return begun;
  const load = (async () => {
    try {
      const response = await fetch(`/${key}.json`);
      if (!response.ok) throw new Error(String(response.status));
      put(key, (await response.json()) as Chapters);
    } catch {
      put(key, null);
    } finally {
      loading.delete(key);
    }
  })();
  loading.set(key, load);
  return load;
};
