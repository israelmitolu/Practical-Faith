import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { titleAndVerse, type Chapters } from "./bible";
import { layOut, notesIn, type Block, type Mark } from "./layout";

const textOf = (blocks: Block[]) =>
  blocks
    .flatMap((block) => ("pieces" in block ? block.pieces.map(({ text }) => text) : []))
    .join("")
    .replace(/\s+/g, " ")
    .trim();

describe("setting a chapter", () => {
  const verses = ["In the beginning was the Word.", "He was with God. “Who are you?”", "", "All things."];

  it("runs verses on in a paragraph, and breaks inside one", () => {
    const blocks = layOut(verses, [[1, 0, "s", "The Word"], [1, 0, "p"], [2, 17, "p"]]);
    expect(blocks).toEqual([
      { kind: "heading", text: "The Word" },
      {
        kind: "p",
        pieces: [
          { verse: 1, starts: true, text: "In the beginning was the Word. ", notes: [] },
          { verse: 2, starts: true, text: "He was with God. ", notes: [] },
        ],
      },
      {
        kind: "p",
        pieces: [
          { verse: 2, starts: false, text: "“Who are you?” ", notes: [] },
          { verse: 4, starts: true, text: "All things. ", notes: [] },
        ],
      },
    ]);
  });

  it("letters footnotes through the chapter, after their words", () => {
    const blocks = layOut(verses, [[1, 16, "f", "Or start"], [1, 30, "f", "Greek Logos"]]);
    const [block] = blocks;
    expect("pieces" in block && block.pieces[0]).toEqual({
      verse: 1,
      starts: true,
      text: "In the beginning",
      notes: [{ letter: "a", verse: 1, text: "Or start" }],
    });
    expect(notesIn(blocks).map(({ letter }) => letter)).toEqual(["a", "b"]);
  });

  it("can put each verse on its own line, and leave out what isn't scripture", () => {
    const marks: Mark[] = [[1, 0, "s", "The Word"], [1, 0, "p"], [1, 16, "f", "Or start"], [2, 17, "p"]];
    const blocks = layOut(verses, marks, { listed: true, extras: false });
    expect(blocks).toHaveLength(3);
    expect(notesIn(blocks)).toEqual([]);
  });
});

/** Every chapter of every version, so that no word is lost or said twice. */
describe.each(["kjv", "bsb", "web"])("the whole %s", (version) => {
  const at = (folder: string) => path.join(import.meta.dirname, "../../public", folder);
  const read = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;

  it("has all its words, in order, however it's set", () => {
    for (const file of readdirSync(at(version))) {
      const chapters = read<Chapters>(path.join(at(version), file));
      const layout = read<Mark[][]>(path.join(at(`study/layout/${version}`), file));
      expect(layout.length, file).toBe(chapters.length);
      chapters.forEach((verses, i) => {
        const words = verses.map((verse) => titleAndVerse(verse)[1]);
        const said = words.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
        if (textOf(layOut(words, layout[i])) !== said) throw new Error(`${file} ${i + 1}`);
        for (const [verse, place] of layout[i]) {
          if (place > (words[verse - 1] ?? "").length) throw new Error(`${file} ${i + 1}:${verse}`);
        }
      });
    }
  });

  it("only breaks between words", () => {
    let inside = 0;
    for (const file of readdirSync(at(version))) {
      const chapters = read<Chapters>(path.join(at(version), file));
      read<Mark[][]>(path.join(at(`study/layout/${version}`), file)).forEach((marks, i) => {
        for (const [verse, place, kind] of marks) {
          const words = titleAndVerse(chapters[i][verse - 1])[1];
          if (kind !== "f" && place > 0 && /\p{L}/u.test(words[place - 1]) && /\p{L}/u.test(words[place] ?? "")) inside++;
        }
      });
    }
    expect(inside).toBe(0);
  });
});
