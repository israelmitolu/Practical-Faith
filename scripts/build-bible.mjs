/*
 * Writes public/bsb/, the whole Berean Standard Bible with a file for each book, so that
 * someone can use any verse. The text is public domain:
 *
 *   curl -L https://bereanbible.com/bsb.txt -o bsb.txt
 *   pnpm bible bsb.txt
 *
 * Each file is a list of chapters, and each chapter a list of verses. The words aren't
 * changed. A psalm's title comes before its first verse, on a line of its own. A verse this
 * Bible leaves out is "".
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [bible] = process.argv.slice(2);
if (!bible) {
  console.error("Which Bible? Try: pnpm bible bsb.txt");
  process.exit(1);
}

/** How a sentence in a psalm's title starts. */
const TITLE = new RegExp(
  `^(?:${[
    "For the choirmaster",
    "For Jeduthun",
    "With stringed instruments",
    "According to",
    "To the tune of",
    "To bring remembrance",
    "Of (?:David|Solomon|Asaph|the sons of Korah)",
    "A (?:Psalm|Maskil|Miktam|Shiggaion|song|love song|prayer)\\b",
    // What was happening when it was written.
    "When (?:Nathan the prophet|the Ziphites|he fought)",
    "After Doeg the Edomite",
  ].join("|")}).*?[.?]”?(?: He said:)? `
);

const titleApart = (words) => {
  let text = words;
  while (TITLE.test(text)) text = text.replace(TITLE, "");
  const title = words.slice(0, words.length - text.length).trim();
  return title ? `${title}\n${text}` : text;
};

const books = new Map();
for (const line of readFileSync(bible, "utf8").split(/\r?\n/)) {
  const [reference, words = ""] = line.split("\t");
  const [, book, chapter, verse] = /^(.+) (\d+):(\d+)$/.exec(reference) ?? [];
  if (!book) continue;
  if (!books.has(book)) books.set(book, []);
  const chapters = books.get(book);
  const verses = (chapters[chapter - 1] ??= []);
  if (verses.length !== verse - 1) throw new Error(`${reference} is out of order`);
  let text = words.replace(/— /g, "—").trim();
  if (book === "Psalm" && verse === "1") text = titleApart(text);
  verses.push(text);
}
if (books.size !== 66) throw new Error(`has ${books.size} books`);

const folder = path.join(import.meta.dirname, "../public/bsb");
mkdirSync(folder, { recursive: true });
for (const [book, chapters] of books) {
  const file = `${book.toLowerCase().replace(/ /g, "-")}.json`;
  const lines = chapters.map((verses) => JSON.stringify(verses));
  writeFileSync(path.join(folder, file), `[\n${lines.join(",\n")}\n]\n`);
}
console.log(`${books.size} books`);
