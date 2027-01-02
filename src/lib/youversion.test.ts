import { describe, expect, it } from "vitest";
import { readPassage, parseReference } from "./bible";
import { sourceOf } from "./types";
import { LICENSED } from "./versions";
import { readLentChapter } from "./youversion";

const readVerses = (html: string) => readLentChapter(html).verses;

const mark = (verse: number | string) =>
  `<span class="yv-v" v="${verse}"></span><span class="yv-vlbl">${verse}</span>`;

describe("a chapter from YouVersion", () => {
  it("keeps the words, and leaves out headings and numbers", () => {
    const html = `<div><div class="s1 yv-h">The <span class="nd">Lord</span> Is My Shepherd</div><div class="r yv-h">(Ezekiel 34:11–24)</div><div class="d">${mark(1)} A Psalm of David.</div><div class="q1">The <span class="nd">Lord</span> is my shepherd;</div><div class="q2">I shall not want.</div><div class="q1">${mark(2)} He makes me lie down in green pastures;</div><div class="q2">He leads me beside quiet waters.</div></div>`;
    expect(readVerses(html)).toEqual([
      "A Psalm of David.\nThe LORD is my shepherd; I shall not want.",
      "He makes me lie down in green pastures; He leads me beside quiet waters.",
    ]);
  });

  it("finds a title that comes before the first verse", () => {
    const html = `<div><div class="d">Of David.</div><div class="q1">${mark(1)}I lift up my soul.</div></div>`;
    expect(readVerses(html)).toEqual(["Of David.\nI lift up my soul."]);
  });

  it("keeps a note at the end of the last verse", () => {
    const html = `<div><div class="q1">${mark(1)}My strength.</div><div class="d">For the choirmaster.</div></div>`;
    expect(readVerses(html)).toEqual(["My strength. For the choirmaster."]);
  });

  it("leaves a gap for verses that are left out or joined to the one before", () => {
    const html = `<div><div class="p">${mark(1)}One. ${mark("2-3")}Two and three. ${mark(5)}<span class="wj">Five.</span></div><div class="p">${mark(6)}The <span class="nd">Lord’s</span> &amp; <i>mine</i>&#8212; yes.</div></div>`;
    expect(readVerses(html)).toEqual([
      "One.",
      "Two and three.",
      "",
      "",
      "Five.",
      "The LORD’s & mine—yes.",
    ]);
  });
});

describe("how a borrowed chapter is set", () => {
  it("knows its headings, paragraphs and footnotes", () => {
    const html = `<div><div class="s1 yv-h">The Vine</div><div class="r yv-h">(Matthew 1:1)</div><div class="p">${mark(1)} <span class="wj">“I am the vine.</span> ${mark(2)}<span class="wj">He cuts off every branch</span><span class="yv-n f"><span class="fr">15:2 </span><span class="ft">Greek for </span><span class="fq">he prunes</span></span> <span class="wj">that bears nothing.</span></div><div class="p">${mark(3)}You are clean.</div></div>`;
    const { verses, marks } = readLentChapter(html);
    expect(verses[1]).toBe("He cuts off every branch that bears nothing.");
    expect(marks).toEqual([
      [1, 0, "s", "The Vine"],
      [1, 0, "p"],
      [2, 24, "f", "Greek for he prunes"],
      [3, 0, "p"],
    ]);
  });

  it("knows the lines of a poem, and the gaps in it", () => {
    const html = `<div><div class="q1">${mark(1)}The <span class="nd">Lord</span> is my shepherd;</div><div class="q2">I shall not want.</div><div class="b"></div><div class="q1">${mark(2)} He leads me.</div></div>`;
    expect(readLentChapter(html).marks).toEqual([
      [1, 0, "1"],
      [1, 25, "2"],
      [2, 0, "b"],
      [2, 0, "1"],
    ]);
  });
});

it("names a borrowed version as scripture, not as a confession", () => {
  for (const { id, short } of LICENSED) {
    const reference = parseReference(`john 11:35 ${short}`)!;
    const chapters: string[][] = [];
    chapters[10] = Array(34).fill("…").concat("Jesus wept.");
    const passage = readPassage(chapters, reference, id)!;
    expect(passage.scripture).toBe(`John 11:35 ${short}`);
    expect(sourceOf(passage)).toBe(`John 11:35 ${short}`);
  }
});
