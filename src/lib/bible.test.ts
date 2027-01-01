import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  addressOf,
  allBooks,
  nameOf,
  neighbour,
  parsePassageId,
  parseReference,
  placeOf,
  readChapter,
  readPassage,
  titleAndVerse,
  whyMissing,
  type Chapters,
} from "./bible";
import { sourceOf, type BuiltInConfession } from "./types";
import { VERSIONS, type VersionId } from "./versions";
import file from "./verses.json";

const folder = path.join(import.meta.dirname, "../../public/bsb");
const bible = new Map<string, Chapters>(
  allBooks.map(({ slug }) => [
    slug,
    JSON.parse(readFileSync(path.join(folder, `${slug}.json`), "utf8")),
  ])
);
const means = (typed: string) => {
  const reference = parseReference(typed);
  return reference && nameOf(reference);
};
const read = (typed: string) => {
  const reference = parseReference(typed)!;
  return readPassage(bible.get(reference.book.slug)!, reference);
};

describe("a reference", () => {
  it.each([
    ["John 3:16", "John 3:16"],
    ["john 3 16", "John 3:16"],
    ["jn3:16", "John 3:16"],
    ["John 3.16", "John 3:16"],
    ["John 3 v 16", "John 3:16"],
    ["john 3v16", "John 3:16"],
    ["john 3 verse 16", "John 3:16"],
    ["John 3:16 BSB", "John 3:16"],
    ["1 Cor. 13:4–7", "1 Corinthians 13:4-7"],
    ["1cor 13 4-7", "1 Corinthians 13:4-7"],
    ["First John 1:9", "1 John 1:9"],
    ["I John 1:9", "1 John 1:9"],
    ["ii tim 1:7", "2 Timothy 1:7"],
    ["ps 91", "Psalm 91"],
    ["Psalms 91:1-2", "Psalm 91:1-2"],
    ["Psalm 91:", "Psalm 91"],
    ["Psalm 91:4-", "Psalm 91:4"],
    ["Psalm 91:4-1", "Psalm 91:4"],
    ["Isaiah 43:1 to 2", "Isaiah 43:1-2"],
    ["is 43", "Isaiah 43"],
    ["phil 4:13", "Philippians 4:13"],
    ["Phillipians 4:13", "Philippians 4:13"],
    ["Galations 5:22", "Galatians 5:22"],
    ["philem 6", "Philemon 1:6"],
    ["Jude 24", "Jude 1:24"],
    ["jude 1", "Jude 1"],
    ["Song of Songs 8:6", "Song of Solomon 8:6"],
    ["song of solomon 8 6", "Song of Solomon 8:6"],
    ["Revelations 21:4", "Revelation 21:4"],
    ["mal 3:10", "Malachi 3:10"],
  ])("%s is %s", (typed, name) => expect(means(typed)).toBe(name));

  it.each(["strength", "john", "", "3:16", "peace 2", "4 John 1:1", "i can do 3", "John 3:16-4:2"])(
    "“%s” isn't one",
    (typed) => expect(parseReference(typed)).toBeNull()
  );
});

describe("the Bible", () => {
  it("has every book, chapter and verse", () => {
    expect(readdirSync(folder)).toHaveLength(66);
    for (const { slug, chapters } of allBooks) expect(bible.get(slug), slug).toHaveLength(chapters);
    const verses = [...bible.values()].flat(2);
    expect(verses).toHaveLength(31102);
    expect(verses.filter((verse) => !verse)).toHaveLength(16);
  });

  it("finds every book by its own name and id", () => {
    for (const { name } of allBooks) {
      expect(means(`${name} 1:2`)).toBe(`${name} 1:2`);
      const { id, scripture } = read(`${name} 1:2-3`)!;
      expect(scripture).toBe(`${name} 1:2-3 BSB`);
      expect(nameOf(parsePassageId(id)!)).toBe(`${name} 1:2-3`);
      // As the account keeps it.
      expect(id).toMatch(/^[^\s,]{1,60}$/);
    }
  });

  it("gives the verse itself", () => {
    expect(read("john 11:35")).toMatchObject({ id: "john-11:35", text: "Jesus wept." });
    expect(read("ps 23:1")?.text).toBe("The LORD is my shepherd; I shall not want.");
    expect(read("phil 4:13")?.text).toBe("I can do all things through Christ who gives me strength.");
  });

  it("says the same as the passages that come with the app", () => {
    // Some of those are only part of their verses.
    const different = (file as BuiltInConfession[]).filter(({ scripture, text }) => {
      const whole = read(scripture)!.text;
      const bare = (words: string) => words.replace(/[“”.,;:—]/g, "").toLowerCase();
      return whole !== text && !bare(whole).includes(bare(text));
    });
    expect(different.map(({ scripture }) => scripture)).toEqual([]);
  });

  it("has no stray titles or marks", () => {
    for (const { book, chapter } of [...Array(150)].map((_, i) => parseReference(`ps ${i + 1}`)!)) {
      const [first] = readChapter(bible.get(book.slug)!, { book, chapter });
      expect(first.text, first.scripture).not.toMatch(/choirmaster|^(Of|A) |Selah|— /);
    }
  });

  it("keeps a psalm's title and Selah for reading, and not for quoting", () => {
    const psalms = bible.get("psalm")!;
    expect(titleAndVerse(psalms[22][0])).toEqual([
      "A Psalm of David.",
      "The LORD is my shepherd; I shall not want.",
    ]);
    expect(titleAndVerse(psalms[90][0])[0]).toBe("");
    expect(psalms.filter(([first]) => first.includes("\n"))).toHaveLength(116);
    expect(psalms[45][2]).toMatch(/Selah$/);
    expect(read("ps 46:3")?.text).not.toContain("Selah");
  });

  it("has nothing for a verse that isn't there", () => {
    for (const typed of ["John 3:37", "John 3:30-40", "John 22:1", "John 3:0", "Acts 8:37"]) {
      expect(read(typed), typed).toBeUndefined();
    }
    const why = (typed: string) => {
      const reference = parseReference(typed)!;
      return whyMissing(bible.get(reference.book.slug)!, reference);
    };
    expect(why("John 3:37")).toBe("John 3 has 36 verses.");
    expect(why("Jonah 9:1")).toBe("Jonah has 4 chapters.");
    expect(why("Acts 8:37")).toBe("The Berean Standard Bible leaves out Acts 8:37.");
    expect(readChapter(bible.get("john")!, parseReference("john 5")!)).toHaveLength(46);
  });
});

describe("the other versions", () => {
  const open = (version: VersionId, slug: string): Chapters =>
    JSON.parse(
      readFileSync(path.join(import.meta.dirname, `../../public/${version}/${slug}.json`), "utf8")
    );
  const say = (version: VersionId, typed: string) => {
    const reference = parseReference(typed)!;
    return readPassage(open(version, reference.book.slug), reference, version);
  };

  it.each(VERSIONS.map(({ id }) => id))("%s has every book and chapter, and no marks", (id) => {
    let verses = 0;
    for (const { slug, chapters } of allBooks) {
      const book = open(id, slug);
      expect(book, slug).toHaveLength(chapters);
      verses += book.flat().length;
      expect(JSON.stringify(book), slug).not.toMatch(/[¶{}<>|*]|\[[^"[]| {2}/);
    }
    expect(verses).toBeGreaterThan(31100);
    const psalms = open(id, "psalm");
    expect(psalms.filter(([first]) => first.includes("\n"))).toHaveLength(116);
    for (const psalm of psalms) {
      const passage = readPassage([psalm], { ...parseReference("ps 1")!, first: 1, last: psalm.length });
      expect(passage?.text).not.toMatch(/\bSelah\b|^(A Psalm|To the chief|For the)/);
    }
  });

  it("says which one it's from, and never calls it a confession", () => {
    expect(say("kjv", "ps 23:1")).toMatchObject({
      text: "The LORD is my shepherd; I shall not want.",
      scripture: "Psalm 23:1 KJV",
    });
    expect(sourceOf(say("kjv", "ps 23:1")!)).toBe("Psalm 23:1 KJV");
    expect(say("web", "ps 23:1")?.text).toBe("The LORD is my shepherd; I shall lack nothing.");
    expect(say("kjv", "acts 8:37")?.text).toMatch(/^And Philip said/);
    expect(placeOf("Psalm 23:1 KJV")).toBe("/bible/psalm/23?v=1");
  });

  it("leaves the town called Selah where it is", () => {
    expect(say("kjv", "2 kings 14:7")?.text).toContain("took Selah by war");
    expect(say("web", "isaiah 16:1")?.text).toContain("from Selah to the wilderness");
  });
});

describe("finding the way around", () => {
  const go = (typed: string, step: 1 | -1) => {
    const to = neighbour(parseReference(typed)!, step);
    return to && nameOf(to);
  };

  it("turns the page, into the next book if need be", () => {
    expect(go("John 3", 1)).toBe("John 4");
    expect(go("Malachi 4", 1)).toBe("Matthew 1");
    expect(go("Matthew 1", -1)).toBe("Malachi 4");
    expect(go("Genesis 1", -1)).toBeUndefined();
    expect(go("Revelation 22", 1)).toBeUndefined();
  });

  it("has an address for a chapter and for verses", () => {
    expect(addressOf(parseReference("1 John 4")!)).toBe("/bible/1-john/4");
    expect(addressOf(parseReference("John 3:16-17")!)).toBe("/bible/john/3?v=16-17");
    expect(placeOf("Psalm 23:1-3 BSB")).toBe("/bible/psalm/23?v=1-3");
    // The app's own confessions draw on more than one place.
    expect(placeOf("2 Corinthians 5:7, Romans 4:21")).toBeUndefined();
  });
});
