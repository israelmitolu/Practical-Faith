import { describe, expect, it } from "vitest";
import { parse, plain, write, type Line } from "./rich-text";

const line = (text: string) => parse(text)[0];

describe("parse", () => {
  it("reads headings, bold, italics and highlighting", () => {
    expect(line("# He is near")).toEqual({ heading: true, spans: [{ text: "He is near" }] });
    expect(line("I am **loved**, *always* and ==chosen==.").spans).toEqual([
      { text: "I am " },
      { text: "loved", bold: true },
      { text: ", " },
      { text: "always", italic: true },
      { text: " and " },
      { text: "chosen", marked: true },
      { text: "." },
    ]);
    expect(line("***both***").spans).toEqual([{ text: "both", bold: true, italic: true }]);
  });

  it("leaves what people already wrote alone", () => {
    for (const text of [
      "I am loved.\n\nHe is near",
      "5 * 3 = 15",
      "grace ** upon grace",
      "#blessed",
      "# ",
      "a == b",
      "*",
      "Ọlọ́run is good \\o/",
      "<b>not html</b>",
    ]) {
      expect(plain(text)).toBe(text);
      expect(parse(text).some((l) => l.heading)).toBe(false);
    }
  });
});

describe("write", () => {
  it("says the same thing back", () => {
    const text = "# A **new** day\n\n*He* keeps ==me==\nand *holds* ***you***";
    expect(write(parse(text))).toBe(text);
  });

  it("keeps spaces outside the marks", () => {
    expect(write([{ heading: false, spans: [{ text: "so " }, { text: "loved ", bold: true }, { text: "by Him" }] }]))
      .toBe("so **loved** by Him");
  });

  it("never loses or changes a character, whatever someone writes", () => {
    const bits = ["a", "word", " ", "*", "**", "=", "==", "#", "# ", "\\", "ọ́", ".", "😀"];
    let seed = 11;
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 4000; i++) {
      const lines: Line[] = Array.from({ length: 1 + next(3) }, () => ({
        heading: false,
        spans: Array.from({ length: next(6) }, () => ({
          text: Array.from({ length: 1 + next(4) }, () => bits[next(bits.length)]).join(""),
          ...(next(2) && { bold: true }),
          ...(next(2) && { italic: true }),
          ...(next(3) === 0 && { marked: true }),
        })),
      }));
      const words = lines.map((l) => l.spans.map((s) => s.text).join("")).join("\n");
      const saved = write(lines);
      expect(plain(saved)).toBe(words);
      // And the styling survives, character by character, except on spaces.
      const styles = (from: Line[]) =>
        from.flatMap((l) =>
          l.spans.flatMap((s) =>
            [...s.text].filter((c) => c.trim()).map((c) => [c, !!s.bold, !!s.italic, !!s.marked].join())
          )
        );
      expect(styles(parse(saved))).toEqual(styles(lines));
    }
  });
});
