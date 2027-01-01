import { allBooks, type Chapters, type Reference } from "./bible";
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

interface Listed {
  id: number;
  copyright: string | null;
  promotional_content: string | null;
}

/** The versions we may show, each with the credit its publisher asks for. */
export type Lent = { version: Version; credit: string }[];

let lent: Promise<Lent> | null = null;
export const readLent = () =>
  (lent ??= (async () => {
    const response = await ask("bibles?language_ranges[]=en&page_size=99");
    if (!response.ok) throw new Error(String(response.status));
    const { data } = (await response.json()) as { data: Listed[] };
    return LICENSED.flatMap((version) => {
      const listed = data.find(({ id }) => id === version.youversion);
      const credit = listed?.copyright?.trim() || listed?.promotional_content?.trim();
      // They can't be shown without it.
      return credit ? { version, credit } : [];
    });
  })().catch((error) => {
    lent = null; // Offline, perhaps. Try again next time.
    throw error;
  }));

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ",
};
const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (found, hex, number, name) =>
    hex || number
      ? String.fromCodePoint(hex ? parseInt(hex, 16) : Number(number))
      : (ENTITIES[name] ?? found)
  );

/**
 * A chapter's verses, from YouVersion's HTML. Takes only the words, so nothing in it can run.
 * They come as in our own files: a psalm's title on a line before its first verse, and "" for
 * a verse that's left out.
 */
export const readVerses = (html: string) => {
  const verses: string[] = [];
  let title = "";
  let verse = 0;
  /** The kind of each tag we're inside. */
  const inside: string[] = [];
  const within = (pattern: RegExp) => inside.some((kind) => pattern.test(kind));

  for (const [, closing, tag, about, text] of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
    if (tag) {
      if (closing) inside.pop();
      else if (!/\/$|^br$/.test(about || tag)) inside.push(/class="([^"]*)"/.exec(about)?.[1] ?? "");
      const number = !closing && /\bv="(\d+)/.exec(about);
      if (number) verse = Number(number[1]);
      // A new line of a poem is a new word.
      if (/^(div|p|br|td|li)$/.test(tag) && verse) verses[verse - 1] = `${verses[verse - 1] ?? ""} `;
      continue;
    }
    // Headings are the publisher's, and the number is shown our own way.
    if (within(/\b(yv-h|yv-vlbl|yv-n)\b/)) continue;
    let words = decode(text);
    // The name of God, which print has in small capitals.
    if (within(/\bnd\b/)) words = words.toUpperCase().replace(/’S\b/g, "’s");
    if (within(/(^|\s)d\b/) && !verses[0]?.trim() && verse <= 1) title += words;
    else if (verse) verses[verse - 1] = (verses[verse - 1] ?? "") + words;
  }

  const tidy = (words = "") => words.replace(/\s+/g, " ").replace(/ ?— ?/g, "—").trim();
  const said = Array.from(verses, tidy);
  if (tidy(title)) said[0] = `${tidy(title)}\n${said[0] ?? ""}`;
  return said;
};

/** "missing" when that version hasn't got it, or isn't ours to show. */
export type Borrowed = { chapters: Chapters; credit: string } | "missing";

export const borrowChapter = async (
  version: Version,
  { book, chapter }: Reference
): Promise<Borrowed> => {
  const code = CODES[allBooks.indexOf(book)];
  const [versions, response] = await Promise.all([
    readLent(),
    ask(`bibles/${version.youversion}/passages/${code}.${chapter}?format=html`),
  ]);
  const credit = versions.find(({ version: { id } }) => id === version.id)?.credit;
  if (!credit || response.status === 403 || response.status === 404) return "missing";
  if (!response.ok) throw new Error(String(response.status));
  const { content } = (await response.json()) as { content: string };
  const chapters: Chapters = [];
  chapters[chapter - 1] = readVerses(content);
  return { chapters, credit };
};
