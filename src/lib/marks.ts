import { parsePassageId, type Reference } from "./bible";

/*
 * What someone marks in their Bible. Colours go on single verses, so that any of a passage
 * can be changed on its own. A note is about the verses that were picked when it was written.
 */

/** Each is one of the marker colours in index.css. */
export const COLOURS = {
  yellow: "faith",
  green: "healing",
  blue: "peace",
  pink: "identity",
  orange: "prosperity",
} as const;

export type Colour = keyof typeof COLOURS;

export interface VerseMark {
  /** A passage's id, such as "john-15:5" or "john-15:5-7". */
  id: string;
  /** Blank when there's only a note. */
  colour: string;
  /** Blank when there's only a colour. */
  note: string;
  /** When it was last changed. */
  at: string;
}

export const LONGEST_NOTE = 5000;

const isColour = (colour: string): colour is Colour => Object.keys(COLOURS).includes(colour);

/** A newer version of the app may have colours this one doesn't. */
export const inkOf = (colour: string) =>
  `var(--mark-${COLOURS[isColour(colour) ? colour : "yellow"]})`;

export const isVerseMark = (value: unknown): value is VerseMark => {
  if (typeof value !== "object" || value === null) return false;
  const { id, colour, note, at } = value as Record<string, unknown>;
  return [id, colour, note, at].every((part) => typeof part === "string");
};

/** Oldest first, and always in the same order, so that two copies can be compared. */
export const byTime = (a: VerseMark, b: VerseMark) =>
  a.at.localeCompare(b.at) || a.id.localeCompare(b.id);

/** Puts one mark in place of what was there. One with nothing on it is taken away. */
const put = (marks: VerseMark[], mark: VerseMark) => {
  const others = marks.filter(({ id }) => id !== mark.id);
  return mark.colour || mark.note ? [...others, mark].sort(byTime) : others;
};

const idAt = ({ book, chapter }: Reference, first: number, last = first) =>
  `${book.slug}-${chapter}:${first}${last > first ? `-${last}` : ""}`;

export const noteId = (reference: Reference) =>
  idAt(reference, reference.first ?? 1, reference.last);

const change = (marks: VerseMark[], id: string, part: Partial<VerseMark>) => {
  const before = marks.find((mark) => mark.id === id);
  return put(marks, {
    id,
    colour: before?.colour ?? "",
    note: before?.note ?? "",
    at: new Date().toISOString(),
    ...part,
  });
};

/** Highlights each verse, or with "" takes the colour off. Notes stay. */
export const paint = (marks: VerseMark[], reference: Reference, colour: Colour | "") => {
  const { first = 1, last = first } = reference;
  let next = marks;
  for (let verse = first; verse <= last; verse++) {
    next = change(next, idAt(reference, verse), { colour });
  }
  return next;
};

/** Writes a note, or with "" takes it away. Colours stay. */
export const jot = (marks: VerseMark[], id: string, note: string) =>
  change(marks, id, { note: note.trim() });

export interface Passage {
  id: string;
  reference: Reference & { first: number; last: number };
  colour: string;
  note: string;
  at: string;
}

const toPassage = (mark: VerseMark): Passage[] => {
  const reference = parsePassageId(mark.id);
  return reference
    ? [{ ...mark, reference: { ...reference, first: reference.first!, last: reference.last! } }]
    : [];
};

/** Newest first. */
export const notesIn = (marks: VerseMark[]) =>
  marks.filter(({ note }) => note).flatMap(toPassage).reverse();

/** Newest first, with verses that run on in the same colour as one passage. */
export const highlightsIn = (marks: VerseMark[]): Passage[] => {
  const verses = marks.filter(({ colour }) => colour).flatMap(toPassage);
  const chapterOf = ({ reference: { book, chapter } }: Passage) => `${book.slug}-${chapter}`;
  const inOrder = [...verses].sort(
    (a, b) =>
      chapterOf(a).localeCompare(chapterOf(b)) || a.reference.first - b.reference.first
  );
  const passages: Passage[] = [];
  for (const verse of inOrder) {
    const before = passages[passages.length - 1];
    if (
      before &&
      chapterOf(before) === chapterOf(verse) &&
      before.colour === verse.colour &&
      before.reference.last + 1 === verse.reference.first
    ) {
      const reference = { ...before.reference, last: verse.reference.last };
      passages[passages.length - 1] = {
        ...before,
        id: noteId(reference),
        reference,
        at: before.at > verse.at ? before.at : verse.at,
      };
    } else passages.push({ ...verse, note: "" });
  }
  return passages.sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
};
