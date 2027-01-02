/*
 * Writes public/study/, which is what turns the plain verses in public/bsb, kjv and web into
 * a Bible that reads like one, and can be studied:
 *
 *   layout/<version>/<book>.json   paragraphs, lines of poetry, headings and footnotes
 *   refs/<book>.json               passages that go with each verse, the most useful first
 *   words/<book>.json              the Hebrew or Greek word behind the King James Version's
 *   strongs/<H or G><n>.json       what each of those words means, and every verse it's in
 *
 * It needs a folder for each of these, unzipped:
 *
 *   bsb    https://bereanbible.com/bsb_usfm.zip                     public domain
 *   kjv    https://ebible.org/Scriptures/eng-kjv2006_usfm.zip       public domain
 *   web    https://ebible.org/Scriptures/engwebp_usfm.zip           public domain
 *   refs   https://a.openbible.info/data/cross-references.zip       CC BY, OpenBible.info
 *   words  strongs-{greek,hebrew}-dictionary.js, from
 *          https://github.com/openscriptures/strongs                CC BY-SA, Open Scriptures
 *
 *   pnpm bible:study bsb/ kjv/ web/ refs/ words/
 *
 * The app credits the last two wherever it shows them.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const [bsb, kjv, web, refs, words] = process.argv.slice(2);
if (!words) {
  console.error("Try: pnpm bible:study bsb/ kjv/ web/ refs/ words/");
  process.exit(1);
}
const PUBLIC = path.join(import.meta.dirname, "../public");

const split = (list) => list.trim().split(/\s+/);
const CODES = split(
  "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV"
);
const SLUGS = split(
  "genesis exodus leviticus numbers deuteronomy joshua judges ruth 1-samuel 2-samuel 1-kings 2-kings 1-chronicles 2-chronicles ezra nehemiah esther job psalm proverbs ecclesiastes song-of-solomon isaiah jeremiah lamentations ezekiel daniel hosea joel amos obadiah jonah micah nahum habakkuk zephaniah haggai zechariah malachi matthew mark luke john acts romans 1-corinthians 2-corinthians galatians ephesians philippians colossians 1-thessalonians 2-thessalonians 1-timothy 2-timothy titus philemon hebrews james 1-peter 2-peter 1-john 2-john 3-john jude revelation"
);
/** What openbible.info calls them. */
const OSIS = split(
  "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev"
);
const FIRST_OF_NEW = CODES.indexOf("MAT");

const load = (version, slug) =>
  JSON.parse(readFileSync(path.join(PUBLIC, version, `${slug}.json`), "utf8"));
const verseOnly = (text) => text.slice(text.indexOf("\n") + 1);
const titleOnly = (text) => text.slice(0, Math.max(0, text.indexOf("\n")));

const fileOf = (folder, code) => {
  const name = readdirSync(folder).find((f) => f.endsWith(".usfm") && f.replace(/^\d+-/, "").startsWith(code));
  if (!name) throw new Error(`No ${code} in ${folder}`);
  return readFileSync(path.join(folder, name), "utf8").replace(/^\uFEFF/, "");
};

/** The app's own kinds: p and m are prose, 1 to 3 how far a line of poetry is set in. */
const KINDS = {
  p: "p", m: "p", nb: "p", pi1: "p", pc: "p", mi: "p", lf: "p",
  q1: "1", q2: "2", q3: "3", qr: "r", qc: "1",
  li1: "1", li2: "2",
};
const HEADINGS = new Set(["s1", "s2", "ms", "ms1", "qa", "sp"]);
/** Lines that aren't shown. A psalm's title is already in the verses' file. */
const SKIPPED = new Set(
  split("id ide h toc1 toc2 toc3 mt1 mt2 mt3 is1 ip ili cl d r")
);

const noteText = (note) =>
  note
    .replace(/^[+-]?\s*/, "")
    .replace(/\\(?:fr|xo) [^\\]*/g, "")
    .replace(/\\ref ([^|\\]*)\|[^\\]*\\ref\*/g, "$1")
    .replace(/\|[^\\]*(?=\\)/g, "")
    .replace(/\\\+?\w+\*?\s?/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Goes through a book in USFM and gives each chapter's marks as [verse, letters, kind, text],
 * where `letters` is how many come before it in the verse, not counting spaces. That's the
 * same in any file of the same words, however they're laid out.
 */
const readMarks = (usfm) => {
  const chapters = [];
  const said = [];
  let marks;
  let verses;
  let verse = 0;
  /** What to do with words: keep them in the verse, in a heading, or not at all. */
  let into = "skip";
  let heading = null;
  const letters = () => (verses[verse] ?? "").replace(/\s/g, "").length;
  /** At the next word, which may be in the next verse. */
  let waiting = [];
  const settle = () => {
    for (const [kind, text] of waiting) marks.push([Math.max(1, verse), letters(), kind, text]);
    waiting = [];
  };
  const endHeading = () => {
    const text = heading?.replace(/\s+/g, " ").trim();
    if (text) waiting.push(["s", text]);
    heading = null;
  };

  const token = /\\(f|x) ([\s\S]*?)\\\1\*|\\(\+?[a-z]+\d?)(\*?)[ \t]?|([^\\]+)/g;
  for (const [, note, inside, marker, closes, text] of usfm.replace(/\r/g, "").matchAll(token)) {
    if (note) {
      // Nothing in the app is at a cross-reference that only the printed page needs.
      if (note === "f" && verse) marks.push([verse, letters(), "f", noteText(inside)]);
    } else if (marker) {
      if (closes || /^\+|^(w|wj|add|nd|tl|qs|k|bk|ref|fv)$/.test(marker)) continue;
      endHeading();
      if (marker === "c") {
        into = "chapter";
        continue;
      }
      if (marker === "v") {
        into = "verse";
        continue;
      }
      if (SKIPPED.has(marker)) into = "skip";
      else if (HEADINGS.has(marker)) {
        into = "heading";
        heading = "";
      } else if (marker === "b") {
        if (marks) waiting.push(["b"]);
      } else if (KINDS[marker]) {
        into = "text";
        waiting.push([KINDS[marker]]);
      } else throw new Error(`What is \\${marker}?`);
    } else if (text) {
      let words = text;
      if (into === "chapter" || into === "verse") {
        const [, number, rest] = /^\s*(\d+)\s?([\s\S]*)$/.exec(text) ?? [];
        if (!number) throw new Error(`Expected a number, not ${text.slice(0, 20)}`);
        if (into === "chapter") {
          marks = chapters[number - 1] = [];
          verses = said[number - 1] = [];
          verse = 0;
          waiting = [];
          into = "skip";
          continue;
        }
        verse = Number(number);
        verses[verse] = "";
        into = "text";
        words = rest;
      }
      if (into === "heading") heading += words.replace(/\|.*$/s, "");
      if (into !== "text" || !verse) continue;
      // What follows | is about the word before it.
      words = words.replace(/\|[^\n]*$/, "");
      if (words.includes("¶")) {
        words = words.replace("¶", "");
        waiting.push(["p"]);
      }
      if (!words.trim()) {
        verses[verse] += " ";
        continue;
      }
      settle();
      verses[verse] += words;
    }
  }
  return { chapters, said };
};

/** Where in a verse the letter with this many before it is. */
const placeIn = (text, letters) => {
  let at = 0;
  let passed = 0;
  while (at < text.length && passed < letters) if (/\S/.test(text[at++])) passed++;
  return at;
};

const letter = (text) => text.replace(/[\s¶]/g, "");
let differ = 0;

/** Where in `ours` is the place that has `letters` before it in `theirs`. */
const nearest = (ours, theirs, letters) => {
  const end = ours.length - (theirs.length - letters);
  const guess = letters > theirs.length / 2 ? end : letters;
  for (const size of [12, 8, 5]) {
    const after = theirs.slice(letters, letters + size);
    const before = theirs.slice(Math.max(0, letters - size), letters);
    const places = [];
    for (let i = 0; i <= ours.length; i++) {
      if (after.length === size && ours.startsWith(after, i)) places.push(i);
      if (before.length === size && ours.endsWith(before, i)) places.push(i);
    }
    if (places.length) return places.sort((a, b) => Math.abs(a - guess) - Math.abs(b - guess))[0];
  }
  return Math.min(Math.max(0, guess), ours.length);
};

const layoutOf = (version, folder, i) => {
  const own = load(version, SLUGS[i]);
  const { chapters, said } = readMarks(fileOf(folder, CODES[i]));
  return own.map((verses, c) =>
    (chapters[c] ?? []).map(([verse, letters, kind, text]) => {
      const title = letter(titleOnly(verses[verse - 1] ?? ""));
      const words = verseOnly(verses[verse - 1] ?? "");
      const theirs = letter(said[c][verse] ?? "");
      let before = letters;
      if (theirs !== letter(words)) {
        if (title && theirs.startsWith(title)) before -= title.length;
        else {
          // A word or two apart, so it goes by the letters on either side of it.
          differ++;
          before = nearest(letter(words), theirs, letters);
        }
      }
      let at = placeIn(words, Math.max(0, before));
      // A line can't start inside a word.
      if (kind !== "f" && at > 0) while (/\p{L}/u.test(words[at - 1]) && /\p{L}/u.test(words[at] ?? "")) at++;
      // A paragraph starts with its first word. A note comes right after the last one.
      if (kind !== "f") while (words[at] === " ") at++;
      return text === undefined ? [verse, at, kind] : [verse, at, kind, text];
    })
  );
};

/** One way of saying a break is enough, and a heading or blank line comes before it. */
const tidyBreaks = (marks) => {
  const order = { b: 0, s: 1, f: 3 };
  const rank = ([, , kind]) => order[kind] ?? 2;
  const sorted = marks
    .map((mark, i) => ({ mark, i }))
    .sort((a, b) => a.mark[0] - b.mark[0] || a.mark[1] - b.mark[1] || rank(a.mark) - rank(b.mark) || a.i - b.i)
    .map(({ mark }) => mark);
  return sorted.filter((mark, i) => {
    const next = sorted[i + 1];
    const same = next && next[0] === mark[0] && next[1] === mark[1];
    return !(same && rank(mark) === rank(next) && (rank(mark) === 2 || rank(mark) === 0));
  });
};

const write = (name, rows) => {
  const file = path.join(PUBLIC, "study", name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, rows);
};
const asRows = (chapters) => `[\n${chapters.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`;

rmSync(path.join(PUBLIC, "study"), { recursive: true, force: true });

// ---- Paragraphs, headings and footnotes
SLUGS.forEach((slug, i) => {
  const berean = layoutOf("bsb", bsb, i);
  write(`layout/bsb/${slug}.json`, asRows(berean.map(tidyBreaks)));
  for (const [version, folder] of [["kjv", kjv], ["web", web]]) {
    const own = load(version, slug);
    const layout = layoutOf(version, folder, i).map((marks, c) => {
      // Neither has headings, so they get the Berean Standard Bible's, where a sentence ends.
      const has = marks.filter(([, , kind]) => kind !== "s");
      for (const [verse, at, kind, text] of berean[c] ?? []) {
        if (kind !== "s" || at !== 0 || !own[c][verse - 1]) continue;
        if (verse > 1 && /,$/.test(own[c][verse - 2])) continue;
        has.push([verse, 0, "s", text]);
        if (!has.some(([v, a, k]) => v === verse && a === 0 && /^[p123r]$/.test(k))) {
          has.push([verse, 0, "p"]);
        }
      }
      return tidyBreaks(has);
    });
    write(`layout/${version}/${slug}.json`, asRows(layout));
  }
});
console.log(`layouts, with ${differ} marks in verses whose words differ`);

// ---- Cross-references
const MOST_REFS = 24;
const place = (text) => {
  const [book, chapter, verse] = text.split(".");
  const i = OSIS.indexOf(book);
  return i < 0 ? null : { i, chapter: Number(chapter), verse: Number(verse) };
};
const numberOf = ({ i, chapter, verse }) => (i + 1) * 1e6 + chapter * 1e3 + verse;
const lengths = SLUGS.map((slug) => load("kjv", slug).map((verses) => verses.length));
const goesWith = new Map();
const file = readdirSync(refs).find((f) => f.endsWith(".txt"));
for (const line of readFileSync(path.join(refs, file), "utf8").split(/\r?\n/).slice(1)) {
  const [from, to, votes] = line.split("\t");
  if (!to || Number(votes) < 1) continue;
  const at = place(from);
  const [start, end] = to.split("-").map(place);
  if (!at || !start) throw new Error(`Where is ${line}?`);
  const key = numberOf(at);
  let last = end?.verse ?? start.verse;
  if (end && (end.chapter !== start.chapter || end.i !== start.i)) {
    last = lengths[start.i][start.chapter - 1];
  }
  if (!goesWith.has(key)) goesWith.set(key, []);
  goesWith.get(key).push({ votes: Number(votes), to: numberOf(start), last, first: start.verse });
}
SLUGS.forEach((slug, i) => {
  const chapters = lengths[i].map((count, c) =>
    Array.from({ length: count }, (_, v) =>
      (goesWith.get(numberOf({ i, chapter: c + 1, verse: v + 1 })) ?? [])
        .sort((a, b) => b.votes - a.votes)
        .slice(0, MOST_REFS)
        .map(({ to, first, last }) => (last > first ? `${to}-${last}` : to))
    )
  );
  write(`refs/${slug}.json`, asRows(chapters));
});
console.log(`${goesWith.size} verses with others that go with them`);

// ---- Words
const uses = new Map();
SLUGS.forEach((slug, i) => {
  const chapters = [];
  let chapter = 0;
  let verse = 0;
  const letterOf = i < FIRST_OF_NEW ? "H" : "G";
  const usfm = fileOf(kjv, CODES[i]).replace(/\\(f|x) [\s\S]*?\\\1\*/g, "");
  for (const [, c, v, text, about] of usfm.matchAll(
    /\\c (\d+)|\\v (\d+)|\\\+?w ([^|\\]*)\|([^\\]*)\\\+?w\*/g
  )) {
    if (c) chapter = Number(c);
    else if (v) verse = Number(v);
    else if (verse) {
      const numbers = [...about.matchAll(/([HG])0*(\d+)/g)].map(([, l, n]) => l + n);
      if (!numbers.length) continue;
      const list = ((chapters[chapter - 1] ??= [])[verse - 1] ??= []);
      list.push([text.trim(), ...numbers.map((n) => (n[0] === letterOf ? Number(n.slice(1)) : n))]);
      for (const number of new Set(numbers)) {
        if (!uses.has(number)) uses.set(number, { verses: new Set(), as: new Map() });
        const use = uses.get(number);
        use.verses.add(numberOf({ i, chapter, verse }));
        const word = text.trim().toLowerCase().replace(/^(?:the|a|an|to|of|and) (?=\S)/, "");
        use.as.set(word, (use.as.get(word) ?? 0) + 1);
      }
    }
  }
  const whole = lengths[i].map((count, c) =>
    Array.from({ length: count }, (_, v) => chapters[c]?.[v] ?? [])
  );
  write(`words/${slug}.json`, asRows(whole));
});

const dictionary = (name) => {
  const text = readFileSync(path.join(words, `strongs-${name}-dictionary.js`), "utf8");
  return JSON.parse(text.slice(text.indexOf("= {") + 2, text.lastIndexOf("}") + 1));
};

const clean = (text = "") => text.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
/** Splits at the semicolons that aren't inside brackets. */
const clauses = (text) => {
  const found = [""];
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (char === ";" && depth === 0) found.push("");
    else found[found.length - 1] += char;
  }
  return found.map((clause) => clause.trim()).filter(Boolean);
};
const ORIGIN = /^(and G\d|and \(|from|or perhaps|probably|perhaps|apparently|akin|only|which|used|compare|a prolonged|a primary)\b/;
/**
 * The file cuts some definitions off at the wrong semicolon, which leaves the word for God
 * as "figuratively, a magistrate". Those are put back together and cut where it starts.
 */
const defined = (entry, isGreek) => {
  const from = clean(entry.derivation).replace(/;$/, "");
  const means = clean(entry.strongs_def);
  const open = from.split("(").length > from.split(")").length;
  const cut =
    open ||
    /^(of uncertain affinity;|properly,)/.test(from) ||
    /^(and|while|or) (G\d|\(to|perhaps|a derivative)/.test(means);
  const whole = { from, means: means || clean(entry.kjv_def).replace(/:?--/g, " ").trim() };
  const [, root] = /^a primitive root (.+)/.exec(from) ?? [];
  if (root && /^(figuratively|by implication)/.test(means)) {
    return { from: "a primitive root", means: `${root}; ${means}` };
  }
  if (!isGreek || !cut) return whole;
  const parts = clauses(`${clean(entry.derivation)} ${means}`);
  let at = from.startsWith("properly,") ? 0 : 1;
  while (at > 0 && at < parts.length - 1 && ORIGIN.test(parts[at])) at++;
  if (at >= parts.length) return whole;
  return { from: parts.slice(0, at).join("; "), means: parts.slice(at).join("; ") };
};
const entries = { ...dictionary("hebrew"), ...dictionary("greek") };
const shelves = new Map();
let missing = 0;
for (const [number, { verses, as }] of uses) {
  const entry = entries[number];
  if (!entry) missing++;
  let before = 0;
  const shelf = `${number[0]}${Math.floor(Number(number.slice(1)) / 100)}`;
  if (!shelves.has(shelf)) shelves.set(shelf, {});
  shelves.get(shelf)[number] = {
    lemma: entry?.lemma ?? "",
    say: entry?.translit ?? entry?.xlit ?? "",
    ...defined(entry ?? {}, number[0] === "G"),
    as: [...as].sort((a, b) => b[1] - a[1]).slice(0, 8),
    // Each is how far on it is from the one before.
    verses: [...verses].map((n) => {
      const step = n - before;
      before = n;
      return step;
    }),
  };
}
for (const [shelf, found] of shelves) {
  const rows = Object.entries(found).map(([n, entry]) => `${JSON.stringify(n)}:${JSON.stringify(entry)}`);
  write(`strongs/${shelf}.json`, `{\n${rows.join(",\n")}\n}\n`);
}
console.log(`${uses.size} words on ${shelves.size} shelves, ${missing} not in the dictionary`);
