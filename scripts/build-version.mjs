/*
 * Writes another version of the Bible, in the same shape as public/bsb/ (see
 * build-bible.mjs). Takes eBible.org's verse-per-line text and, for the psalms' titles, its
 * USFM. Only for versions in the public domain:
 *
 *   curl -LO https://ebible.org/Scriptures/eng-kjv2006_vpl.zip
 *   curl -LO https://ebible.org/Scriptures/eng-kjv2006_usfm.zip
 *   pnpm bible:version kjv eng-kjv2006_vpl.txt 20-PSAeng-kjv2006.usfm
 *
 * The World English Bible is engwebp, and goes in "web". The words aren't changed: only marks
 * for a printed page go, which are the King James Version's ¶ and [brackets].
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [version, text, psalms] = process.argv.slice(2);
if (!version || !text || !psalms) {
  console.error("Try: pnpm bible:version kjv eng-kjv2006_vpl.txt 20-PSAeng-kjv2006.usfm");
  process.exit(1);
}

const CODES =
  "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV".split(
    " "
  );
const SLUGS =
  "genesis exodus leviticus numbers deuteronomy joshua judges ruth 1-samuel 2-samuel 1-kings 2-kings 1-chronicles 2-chronicles ezra nehemiah esther job psalm proverbs ecclesiastes song-of-solomon isaiah jeremiah lamentations ezekiel daniel hosea joel amos obadiah jonah micah nahum habakkuk zephaniah haggai zechariah malachi matthew mark luke john acts romans 1-corinthians 2-corinthians galatians ephesians philippians colossians 1-thessalonians 2-thessalonians 1-timothy 2-timothy titus philemon hebrews james 1-peter 2-peter 1-john 2-john 3-john jude revelation".split(
    " "
  );

const tidy = (words) =>
  words
    .replace(/[¶[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** What comes before verse 1 of each psalm. */
const titles = new Map();
let psalm = 0;
let started = true;
for (const line of readFileSync(psalms, "utf8").split(/\r?\n/)) {
  const chapter = /^\\c (\d+)/.exec(line);
  if (chapter) {
    psalm = Number(chapter[1]);
    started = false;
  } else if (/^\\v /.test(line)) {
    started = true;
  } else if (!started && /^\\d /.test(line)) {
    const title = line
      .slice(3)
      .replace(/\\(f|x) .*?\\\1\*/g, "")
      .replace(/\|[^\\]*(?=\\)/g, "")
      .replace(/\\\+?\w+\*?\s?/g, (mark) => (mark.includes("*") ? mark.replace(/\S+/, "") : ""));
    titles.set(psalm, tidy(title));
  }
}

const books = new Map(CODES.map((code) => [code, []]));
for (const line of readFileSync(text, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const [, code, chapter, verse, words] = /^(\w{3}) (\d+):(\d+) ?(.*)$/.exec(line) ?? [];
  if (!code) continue;
  const chapters = books.get(code);
  if (!chapters) throw new Error(`Which book is ${code}?`);
  const verses = (chapters[chapter - 1] ??= []);
  if (verses.length !== verse - 1) throw new Error(`${code} ${chapter}:${verse} is out of order`);
  let said = tidy(words);
  const title = code === "PSA" && verse === "1" && titles.get(Number(chapter));
  if (title) {
    if (!said.startsWith(`${title} `)) throw new Error(`Psalm ${chapter} doesn't start "${title}"`);
    said = said.slice(title.length + 1);
    // Psalm 119 has the letters of an alphabet there, which isn't a title.
    if (/[a-z]/.test(title)) said = `${title}\n${said}`;
  }
  verses.push(said);
}

const folder = path.join(import.meta.dirname, "../public", version);
mkdirSync(folder, { recursive: true });
[...books.values()].forEach((chapters, i) => {
  if (chapters.length === 0) throw new Error(`${CODES[i]} is missing`);
  const lines = chapters.map((verses) => JSON.stringify(verses));
  writeFileSync(path.join(folder, `${SLUGS[i]}.json`), `[\n${lines.join(",\n")}\n]\n`);
});
console.log(`${readdirSync(folder).length} books, ${titles.size} titles`);
