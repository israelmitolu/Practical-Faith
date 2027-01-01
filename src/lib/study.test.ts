import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { allBooks, findBySlug, fromNumber, nameOf, type Chapters } from "./bible";
import { findWords, shelfOf, versesOf, type Entry } from "./study";

const at = (file: string) => path.join(import.meta.dirname, "../../public", file);
const read = <T>(file: string) => JSON.parse(readFileSync(at(file), "utf8")) as T;
const kjv = allBooks.map((book) => [book, read<Chapters>(`kjv/${book.slug}.json`)] as [typeof book, Chapters]);
const isVerse = (n: number) => {
  const { book, chapter, first } = fromNumber(n);
  const verses = kjv.find(([{ slug }]) => slug === book?.slug)?.[1][chapter - 1];
  return !!verses && first >= 1 && first <= verses.length;
};

describe("finding words", () => {
  const find = (query: string) => findWords(kjv, query).map(({ reference }) => nameOf(reference));

  it("finds a verse someone half remembers", () => {
    expect(find("the lord is my shepherd")[0]).toBe("Psalm 23:1");
    expect(find("God so loved the world")[0]).toBe("John 3:16");
  });

  it("takes words in any order, and however they're typed", () => {
    expect(find("shepherd want")).toContain("Psalm 23:1");
    expect(find("FATHER’S house")).toEqual(find("father's house"));
    expect(find("  ")).toEqual([]);
    expect(find("xylophone")).toEqual([]);
  });

  it("starts at the start of a word", () => {
    expect(find("art")).not.toContain("John 3:16"); // "heart", "part"
    expect(find("love").length).toBeGreaterThan(300);
  });
});

describe("what's there to study", () => {
  it("has related passages that exist, for most verses", () => {
    let some = 0;
    for (const { slug } of allBooks) {
      for (const verses of read<(number | string)[][][]>(`study/refs/${slug}.json`)) {
        for (const places of verses) {
          if (places.length) some++;
          for (const place of places) {
            const [start, last] = String(place).split("-").map(Number);
            if (!isVerse(start)) throw new Error(`${slug}: ${place}`);
            if (last && last <= start % 1000) throw new Error(`${slug}: ${place}`);
          }
        }
      }
    }
    expect(some).toBeGreaterThan(29_000);
  });

  it("knows every word it points to", () => {
    const shelves = new Map<string, Record<string, Entry>>();
    for (const file of readdirSync(at("study/strongs"))) {
      shelves.set(`strongs/${file.replace(".json", "")}`, read(`study/strongs/${file}`));
    }
    for (const book of allBooks) {
      const letter = allBooks.indexOf(book) < 39 ? "H" : "G";
      for (const verses of read<[string, ...(number | string)[]][][][]>(`study/words/${book.slug}.json`)) {
        for (const [, ...numbers] of verses.flat()) {
          for (const n of numbers) {
            const number = typeof n === "number" ? letter + n : n;
            if (!shelves.get(shelfOf(number))?.[number]) throw new Error(`${book.slug}: ${number}`);
          }
        }
      }
    }
  });

  it("finds a word's verses", () => {
    const love = read<Record<string, Entry>>("study/strongs/G0.json").G26;
    expect(love.lemma).toBe("ἀγάπη");
    const verses = versesOf(love).map(nameOf);
    expect(verses).toContain("1 Corinthians 13:4");
    expect(verses).toContain("1 John 4:8");
  });

  it("is there for every book", () => {
    for (const { slug } of allBooks) {
      for (const folder of ["layout/kjv", "layout/bsb", "layout/web", "refs", "words"]) {
        expect(existsSync(at(`study/${folder}/${slug}.json`))).toBe(true);
      }
    }
    expect(findBySlug("john")).toBe(fromNumber(43_003_016).book);
  });
});
