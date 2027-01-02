/*
 * How a chapter is set on the page. The verses are kept as plain words, and this says where
 * in them a paragraph or a line of poetry starts, and where a heading or footnote goes. It
 * comes from public/study/layout for the versions that come with the app, and from the page
 * itself for one that's borrowed.
 */

/**
 * p is a paragraph, 1 to 3 a line of poetry and how far it's set in, r a line at the right,
 * b a gap, s a heading and f a footnote.
 */
export type Kind = "p" | "1" | "2" | "3" | "r" | "b" | "s" | "f";

/** Where it is: the verse, and how many characters into its words. */
export type Mark = [verse: number, at: number, kind: Kind, text?: string];

export interface Note {
  /** "a", "b" and so on through the chapter. */
  letter: string;
  verse: number;
  text: string;
}

/** Some of a verse. One that runs over lines or paragraphs is in several pieces. */
export interface Piece {
  verse: number;
  /** Its first piece, which the number goes before. */
  starts: boolean;
  text: string;
  /** The footnotes at the end of it. */
  notes: Note[];
}

export type Block =
  | { kind: "heading"; text: string }
  | { kind: "gap" }
  | { kind: "p" | "1" | "2" | "3" | "r"; pieces: Piece[] };

/** a to z, then aa. */
const letterFor = (n: number): string =>
  (n >= 26 ? letterFor(Math.floor(n / 26) - 1) : "") + String.fromCharCode(97 + (n % 26));

type Lines = Extract<Block, { pieces: Piece[] }>;

/**
 * The chapter in the order it's read. `verses` are its words, without a psalm's title. One
 * that this Bible leaves out is "".
 */
export const layOut = (
  verses: string[],
  marks: Mark[],
  { listed = false, extras = true }: { listed?: boolean; extras?: boolean } = {}
): Block[] => {
  const blocks: Block[] = [];
  let lines: Lines | null = null;
  let noted = 0;

  const open = (kind: Lines["kind"]) => {
    lines = { kind, pieces: [] };
    blocks.push(lines);
    return lines;
  };
  const gap = () => {
    if (blocks.length && blocks[blocks.length - 1].kind !== "gap") blocks.push({ kind: "gap" });
  };

  verses.forEach((words, i) => {
    if (!words) return;
    const verse = i + 1;
    let from = 0;
    let started = false;
    const add = (to: number) => {
      const text = words.slice(from, to);
      // A space on its own waits for the words after it.
      if (!text.trim()) return;
      from = to;
      (lines ?? open("p")).pieces.push({ verse, starts: !started, text, notes: [] });
      started = true;
    };
    if (listed) lines = null;

    for (const [, at, kind, text = ""] of marks.filter(([of]) => of === verse)) {
      if (kind === "f") {
        if (!extras) continue;
        // Right after the word it's about, before the space.
        add(Math.max(from, at));
        const pieces = (lines as Lines | null)?.pieces;
        const last = pieces?.[pieces.length - 1];
        if (last?.verse === verse) last.notes.push({ letter: letterFor(noted++), verse, text });
        continue;
      }
      if (kind === "s") {
        if (!extras) continue;
        add(Math.max(from, at));
        blocks.push({ kind: "heading", text });
        lines = null;
      } else if (!listed) {
        add(Math.max(from, at));
        if (kind === "b") {
          gap();
          lines = null;
        } else open(kind);
      }
    }
    add(words.length);
    // Words run on from one verse to the next with a space between.
    const pieces = (lines as Lines | null)?.pieces;
    const last = pieces?.[pieces.length - 1];
    if (last) last.text = `${last.text.trimEnd()} `;
  });

  return blocks.filter((block) => !("pieces" in block) || block.pieces.length > 0);
};

/** Every footnote in a chapter, in order. */
export const notesIn = (blocks: Block[]) =>
  blocks.flatMap((block) =>
    "pieces" in block ? block.pieces.flatMap(({ notes }) => notes) : []
  );

/** Where in some words the letter with this many before it is, not counting spaces. */
export const placeIn = (words: string, letters: number) => {
  let at = 0;
  for (let passed = 0; at < words.length && passed < letters; at++) {
    if (/\S/.test(words[at])) passed++;
  }
  return at;
};
