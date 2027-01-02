import { useEffect, useState } from "react";
import { allBooks, fromNumber, getShelf, loadBook, onShelf, titleAndVerse, type Reference } from "./bible";
import type { Mark } from "./layout";
import type { VersionId } from "./versions";

/*
 * What helps someone study: see scripts/build-study.mjs, which writes public/study. Each file
 * is fetched when it's first wanted, and kept while the app is open.
 */

const files = new Map<string, Promise<unknown>>();

const load = <T>(file: string): Promise<T> => {
  let found = files.get(file) as Promise<T> | undefined;
  if (!found) {
    found = fetch(`/study/${file}.json`).then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<T>;
    });
    // Offline, perhaps. It can be asked for again.
    found.catch(() => files.delete(file));
    files.set(file, found);
  }
  return found;
};

/** A file: undefined until it's here, and null if it couldn't be fetched. */
const useFile = <T>(file: string | undefined) => {
  const [got, setGot] = useState<{ file: string; value: T | null }>();
  useEffect(() => {
    if (!file) return;
    let current = true;
    const show = (value: T | null) => current && setGot({ file, value });
    load<T>(file).then(show, () => show(null));
    return () => {
      current = false;
    };
  }, [file]);
  return got && got.file === file ? got.value : undefined;
};

/** How each chapter of a book is set. */
export const useLayout = (slug: string, version: VersionId | undefined) =>
  useFile<Mark[][]>(version && `layout/${version}/${slug}`);

/** Passages that go with a verse, the most useful first. */
export const useRelated = ({ book, chapter }: Reference, verse: number) => {
  const chapters = useFile<(number | string)[][][]>(`refs/${book.slug}`);
  return (
    chapters &&
    (chapters[chapter - 1]?.[verse - 1] ?? []).map((place): Reference => {
      const [start, last] = String(place).split("-").map(Number);
      const reference = fromNumber(start);
      return { ...reference, last: last || reference.first };
    })
  );
};

/** Some words of the King James Version, and the numbers of the words they translate. */
export interface Word {
  text: string;
  /** Such as "G26". */
  numbers: string[];
}

const FIRST_OF_NEW = allBooks.findIndex(({ slug }) => slug === "matthew");

export const useWords = ({ book, chapter }: Reference, verse: number): Word[] | null | undefined => {
  const chapters = useFile<[string, ...(number | string)[]][][][]>(`words/${book.slug}`);
  const letter = allBooks.indexOf(book) < FIRST_OF_NEW ? "H" : "G";
  return (
    chapters &&
    (chapters[chapter - 1]?.[verse - 1] ?? []).map(([text, ...numbers]) => ({
      text,
      numbers: numbers.map((n) => (typeof n === "number" ? letter + n : n)),
    }))
  );
};

/** What Strong's dictionary says of a word, and where it is. */
export interface Entry {
  lemma: string;
  /** How it's said, in our letters. */
  say: string;
  means: string;
  from: string;
  /** How the King James Version puts it, and how often. */
  as: [word: string, times: number][];
  /** Every verse it's in, each as how far on it is from the one before. */
  verses: number[];
}

export const shelfOf = (number: string) =>
  `strongs/${number[0]}${Math.floor(Number(number.slice(1)) / 100)}`;

export const useEntry = (number: string | undefined) => {
  const shelf = useFile<Record<string, Entry>>(number && shelfOf(number));
  return shelf && number ? (shelf[number] ?? null) : (shelf as null | undefined);
};

/** Several entries at once, as they come. */
export const useEntries = (numbers: string[]) => {
  const [found, setFound] = useState<Record<string, Entry>>({});
  const wanted = [...new Set(numbers.map(shelfOf))].sort().join(" ");
  useEffect(() => {
    let current = true;
    for (const shelf of wanted.split(" ").filter(Boolean)) {
      load<Record<string, Entry>>(shelf).then(
        (entries) => current && setFound((now) => ({ ...now, ...entries })),
        () => {}
      );
    }
    return () => {
      current = false;
    };
  }, [wanted]);
  return found;
};

export const versesOf = ({ verses }: Entry) => {
  let at = 0;
  return verses.map((step) => fromNumber((at += step)));
};

// ---- Searching every word of the Bible

export interface Found {
  reference: Reference & { first: number };
  text: string;
}

/** Apostrophes and dashes are typed in more ways than they're printed. */
const simple = (text: string) =>
  text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[—–-]/g, " ")
    .replace(/[^\p{L}\p{N}' ]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

export const termsIn = (query: string) => simple(query).split(" ").filter(Boolean);

/**
 * Every verse with all of these words in it. One that has them in a row comes first, since
 * that's someone trying to remember a verse.
 */
export const findWords = (books: [Reference["book"], string[][]][], query: string): Found[] => {
  const terms = termsIn(query);
  if (!terms.length) return [];
  const phrase = ` ${terms.join(" ")}`;
  const together: Found[] = [];
  const apart: Found[] = [];
  for (const [book, chapters] of books) {
    chapters.forEach((verses, c) =>
      verses.forEach((verse, v) => {
        const text = titleAndVerse(verse)[1];
        const words = ` ${simple(text)}`;
        if (!terms.every((term) => words.includes(` ${term}`))) return;
        const found = { reference: { book, chapter: c + 1, first: v + 1, last: v + 1 }, text };
        (words.includes(phrase) ? together : apart).push(found);
      })
    );
  }
  return [...together, ...apart];
};

/** The whole of a version: about a megabyte to fetch, once. Null if some of it wouldn't come. */
export const loadWhole = async (version: VersionId) => {
  await Promise.all(allBooks.map(({ slug }) => loadBook(slug, version)));
  const shelf = getShelf();
  const books = allBooks.map(
    (book) => [book, shelf.get(onShelf(book.slug, version))] as [Reference["book"], string[][]]
  );
  return books.every(([, chapters]) => chapters) ? books : null;
};

/** Some words in parts, with the ones they looked for picked out. */
export const passagesOf = (text: string, terms: string[]) => {
  if (!terms.length) return [{ text, matched: false }];
  const any = terms
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['‘’]"))
    .join("|");
  return text
    .split(new RegExp(`(?<![\\p{L}\\p{N}])((?:${any})[\\p{L}\\p{N}]*)`, "giu"))
    .map((part, i) => ({ text: part, matched: i % 2 === 1 }))
    .filter(({ text }) => text);
};
