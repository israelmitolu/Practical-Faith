import { allBooks, type Chapters, type Reference } from "./bible";
import { placeIn, type Kind, type Mark } from "./layout";
import { LICENSED, type Version } from "./versions";

/*
 * Bible versions that belong to a publisher, read from YouVersion a chapter at a time. They
 * may be shown but not kept, so nothing here is stored: the browser reuses an answer for as
 * long as YouVersion says it can. Nothing is asked until someone looks for another version.
 */

/** Says which app is asking. It's public, like the id of an app that people sign in to. */
const KEY: string = import.meta.env.VITE_YOUVERSION_KEY ?? "";
export const hasYouVersion = KEY !== "";

const ask = (path: string) =>
  fetch(`https://api.youversion.com/v1/${path}`, { headers: { "X-YVP-App-Key": KEY } });

/** What YouVersion calls each book. */
const CODES =
  "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(
    " "
  );

/** The versions whose publishers have said yes to us. */
let lent: Promise<Version[]> | null = null;
export const readLent = () =>
  (lent ??= (async () => {
    const response = await ask("bibles?language_ranges[]=en&page_size=99");
    if (!response.ok) throw new Error(String(response.status));
    const { data } = (await response.json()) as { data: { id: number }[] };
    return LICENSED.filter(({ youversion }) => data.some(({ id }) => id === youversion));
  })().catch((error) => {
    lent = null; // Offline, perhaps. Try again next time.
    throw error;
  }));

const credits = new Map<Version, Promise<string>>();
/** What its publisher asks to have shown with it. The list of versions leaves it out. */
const readCredit = (version: Version) => {
  let credit = credits.get(version);
  if (!credit) {
    credit = (async () => {
      const response = await ask(`bibles/${version.youversion}`);
      if (response.status === 403 || response.status === 404) return "";
      if (!response.ok) throw new Error(String(response.status));
      const about = (await response.json()) as {
        copyright?: string | null;
        promotional_content?: string | null;
      };
      return plainWords(about.copyright) || plainWords(about.promotional_content);
    })();
    credit.catch(() => credits.delete(version));
    credits.set(version, credit);
  }
  return credit;
};

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ",
};
const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (found, hex, number, name) =>
    hex || number
      ? String.fromCodePoint(hex ? parseInt(hex, 16) : Number(number))
      : (ENTITIES[name] ?? found)
  );

/** The words of a little HTML, and nothing else of it. */
const plainWords = (html?: string | null) =>
  decode((html ?? "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

/** What their paragraphs are called, and what we call them. Others start a plain one. */
const KINDS: [RegExp, Kind][] = [
  [/^(q|q1|qc|li|li1)$/, "1"],
  [/^(q2|li2)$/, "2"],
  [/^(q3|q4|li3)$/, "3"],
  [/^(qr|pmr|pr)$/, "r"],
  [/^b$/, "b"],
];
const kindOf = (name: string) => KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? "p";

/** Marks with how many letters come before them, which tidying the spaces won't change. */
const lettersIn = (words = "") => words.replace(/\s/g, "").length;

export interface LentChapter {
  verses: string[];
  marks: Mark[];
}

/**
 * A chapter's verses and how they're set, from YouVersion's HTML. Takes only the words, so
 * nothing in it can run. The verses come as in our own files: a psalm's title on a line before
 * its first verse, and "" for a verse that's left out.
 */
export const readLentChapter = (html: string): LentChapter => {
  const verses: string[] = [];
  const marks: Mark[] = [];
  let title = "";
  let verse = 0;
  let heading: string | null = null;
  let note: string | null = null;
  /** What's to start at the next word. */
  let waiting: [Kind, string?][] = [];
  /** The class of each tag we're inside. */
  const inside: string[] = [];
  const within = (pattern: RegExp) => inside.some((kind) => pattern.test(kind));

  for (const [, closing, tag, about, text] of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
    if (tag) {
      if (closing) {
        const left = inside.pop() ?? "";
        if (/\byv-h\b/.test(left) && heading !== null) {
          const words = heading.replace(/\s+/g, " ").trim();
          if (words) waiting.push(["s", words]);
          heading = null;
        }
        if (/\byv-n\b/.test(left) && note !== null) {
          const words = note.replace(/\s+/g, " ").trim();
          if (words && verse) marks.push([verse, lettersIn(verses[verse - 1]), "f", words]);
          note = null;
        }
      } else if (!/\/$|^br$/.test(about || tag)) {
        const name = /class="([^"]*)"/.exec(about)?.[1] ?? "";
        inside.push(name);
        if (/\byv-n\b/.test(name)) note = "";
        else if (/\byv-h\b/.test(name)) {
          // Under a heading is where else the story is told, which isn't a heading too.
          if (!/^(r|mr|sr)\b/.test(name)) heading = "";
        } else if (tag === "div" || tag === "p") {
          if (name && !/^d\b/.test(name)) waiting.push([kindOf(name.split(" ")[0])]);
        }
      }
      const number = !closing && /\bv="(\d+)/.exec(about);
      if (number) verse = Number(number[1]);
      // A new line of a poem is a new word.
      if (/^(div|p|br|td|li)$/.test(tag) && verse) verses[verse - 1] = `${verses[verse - 1] ?? ""} `;
      continue;
    }
    // The number is shown our own way, and a note says which verse it's on by where it is.
    if (within(/\b(yv-vlbl|fr|xo)\b/)) continue;
    let words = decode(text);
    // The name of God, which print has in small capitals.
    if (within(/\bnd\b/)) words = words.toUpperCase().replace(/’S\b/g, "’s");
    if (note !== null) note += words;
    else if (heading !== null) heading += words;
    else if (within(/\byv-h\b/)) continue;
    else if (within(/(^|\s)d\b/) && !verses[0]?.trim() && verse <= 1) title += words;
    else if (verse) {
      if (words.trim()) {
        const at = lettersIn(verses[verse - 1]);
        // The last way of starting a line is the one it has.
        const starts = waiting.filter(([kind]) => kind !== "s" && kind !== "b").slice(-1);
        if (waiting.some(([kind]) => kind === "b")) marks.push([verse, at, "b"]);
        for (const [kind, said] of waiting) if (kind === "s") marks.push([verse, at, "s", said]);
        for (const [kind] of starts) marks.push([verse, at, kind]);
        waiting = [];
      }
      verses[verse - 1] = (verses[verse - 1] ?? "") + words;
    }
  }

  const tidy = (words = "") => words.replace(/\s+/g, " ").replace(/ ?— ?/g, "—").trim();
  const said = Array.from(verses, tidy);
  const placed = marks.map(([of, letters, kind, text]): Mark => {
    const words = said[of - 1] ?? "";
    let at = placeIn(words, letters);
    if (kind !== "f") while (words[at] === " ") at++;
    return text === undefined ? [of, at, kind] : [of, at, kind, text];
  });
  if (tidy(title)) said[0] = `${tidy(title)}\n${said[0] ?? ""}`;
  return { verses: said, marks: placed };
};

/** "missing" when that version hasn't got it, or isn't ours to show. */
export type Borrowed = { chapters: Chapters; marks: Mark[]; credit: string } | "missing";

export const borrowChapter = async (
  version: Version,
  { book, chapter }: Reference
): Promise<Borrowed> => {
  const code = CODES[allBooks.indexOf(book)];
  const [credit, response] = await Promise.all([
    readCredit(version),
    ask(
      `bibles/${version.youversion}/passages/${code}.${chapter}?format=html&include_headings=true&include_notes=true`
    ),
  ]);
  // It can't be shown without saying whose it is.
  if (!credit || response.status === 403 || response.status === 404) return "missing";
  if (!response.ok) throw new Error(String(response.status));
  const { content } = (await response.json()) as { content: string };
  const { verses, marks } = readLentChapter(content);
  if (!verses.some(Boolean)) return "missing";
  const chapters: Chapters = [];
  chapters[chapter - 1] = verses;
  return { chapters, marks, credit };
};
