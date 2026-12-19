/*
 * Writes src/lib/verses.json from scripts/verses.txt, so that nobody types scripture by
 * hand. The words are copied from the Berean Standard Bible, which is public domain:
 *
 *   curl -L https://bereanbible.com/bsb.txt -o bsb.txt
 *   pnpm verses bsb.txt
 *
 * Only what any quotation would change is changed: psalm titles and "Selah" are left out, a
 * quotation mark that opens or closes outside the passage is matched, and a passage that
 * starts or stops inside a sentence gets its capital letter and full stop.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const MOODS = [
  "joyful",
  "peaceful",
  "anxious",
  "fearful",
  "sad",
  "hopeful",
  "grateful",
  "discouraged",
  "overwhelmed",
];
const LONGEST = 450;
const here = import.meta.dirname;

const [bible] = process.argv.slice(2);
if (!bible) {
  console.error("Which Bible? Try: pnpm verses bsb.txt");
  process.exit(1);
}

const source = new Map(
  readFileSync(bible, "utf8")
    .split(/\r?\n/)
    .map((line) => line.split("\t"))
    .filter(([reference, words]) => /\d+:\d+$/.test(reference) && words)
    .map(([reference, words]) => [reference, words.trim()])
);

const idOf = (reference) => reference.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const read = (reference) => {
  const [, chapter, first, last = first] = /^(.+ \d+):(\d+)(?:-(\d+))?$/.exec(reference) ?? [];
  if (!chapter) throw new Error("isn't a reference like John 14:27 or Psalm 23:1-3");
  const words = [];
  for (let verse = Number(first); verse <= Number(last); verse++) {
    const found = source.get(`${chapter}:${verse}`);
    if (!found) throw new Error(`has no verse ${verse}`);
    words.push(found);
  }
  return words.join(" ").replace(/— /g, "—");
};

/** The part between some first words and some last words. Either can be left out. */
const cut = (words, part) => {
  const [first, last] = part.split("...").map((side) => side.trim());
  const start = first ? words.indexOf(first) : 0;
  if (start < 0) throw new Error(`doesn't say “${first}”`);
  const end = last ? words.indexOf(last, start) : words.length;
  if (end < 0) throw new Error(`doesn't go on to say “${last}”`);
  return words.slice(start, last ? end + last.length : end);
};

const tidy = (words) => {
  let text = words.replace(/\s*\bSelah\b/g, "").trim();
  text = text.replace(/[,;:—]$/, "").replace(/([^.!?”’])$/, "$1.");
  text = text.replace(/^([“‘]*)(\p{Ll})/u, (_, marks, letter) => marks + letter.toUpperCase());

  let open = 0;
  for (const mark of text.match(/[“”]/g) ?? []) {
    if (mark === "“") open++;
    else if (open > 0) open--;
    else text = `“${text}`;
  }
  if (open > 1) throw new Error("opens more than one quotation");
  return open ? `${text}”` : text;
};

const verses = [];
const problems = [];
let category = "";
for (const line of readFileSync(path.join(here, "verses.txt"), "utf8").split(/\r?\n/)) {
  if (!line.trim() || line.startsWith("//")) continue;
  if (line.startsWith("#")) {
    category = line.slice(1).trim();
    continue;
  }
  const [reference, feelings = "", part = ""] = line.split("|").map((piece) => piece.trim());
  try {
    const moods = feelings.split(/\s+/).filter(Boolean);
    const unknown = moods.filter((mood) => !MOODS.includes(mood));
    if (moods.length === 0 || unknown.length) throw new Error(`has a mood we don't: ${unknown}`);
    if (verses.some((verse) => verse.id === idOf(reference))) throw new Error("is there twice");
    const text = tidy(part ? cut(read(reference), part) : read(reference));
    if (text.length > LONGEST) throw new Error(`is too long to say (${text.length} letters)`);
    if (/choirmaster|\b(Psalm|Maskil|Miktam|Song) of\b|^Of David/i.test(text)) {
      throw new Error("still has its title. Say where it starts");
    }
    verses.push({
      id: idOf(reference),
      text,
      scripture: `${reference} BSB`,
      category,
      moods,
    });
  } catch (error) {
    problems.push(`${reference} ${error.message}`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
writeFileSync(
  path.join(here, "../src/lib/verses.json"),
  `[\n${verses.map((verse) => `  ${JSON.stringify(verse)}`).join(",\n")}\n]\n`
);
console.log(`${verses.length} passages`);
