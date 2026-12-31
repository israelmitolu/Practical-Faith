import { describe, expect, it } from "vitest";
import { fitText, fitTogether } from "./fit-text";

/** Every letter is half as wide as it is tall. */
const measure = (text: string, size: number) => text.length * size * 0.5;
const room = { width: 800, height: 1000, max: 100, min: 30, leading: 1.3, measure };

describe("fitText", () => {
  it("makes short words as large as allowed", () => {
    expect(fitText({ ...room, text: "I am healed" })).toEqual({
      size: 100,
      lines: ["I am healed"],
    });
  });

  it("shrinks longer ones until every word is in", () => {
    const text = "I walk by faith and not by sight ".repeat(9).trim();
    const { size, lines } = fitText({ ...room, text });
    expect(size).toBeLessThan(100);
    expect(lines.join(" ")).toBe(text);
    expect(lines.length * size * 1.3).toBeLessThanOrEqual(1000);
    expect(lines.every((line) => measure(line, size) <= 800)).toBe(true);
  });

  it("keeps the lines someone wrote", () => {
    expect(fitText({ ...room, text: "One\n\ntwo\n" }).lines).toEqual(["One", "two"]);
  });

  it("doesn't leave a word alone on the last line", () => {
    const { lines } = fitText({ ...room, text: "aaaa bbbb cccc dddd" });
    expect(lines).toEqual(["aaaa bbbb", "cccc dddd"]);
  });

  it("ends in an ellipsis when there's far too much", () => {
    const { size, lines } = fitText({ ...room, text: "word, ".repeat(900) });
    expect(size).toBe(30);
    expect(lines[lines.length - 1]).toMatch(/word…$/);
    expect(lines.length * size * 1.3).toBeLessThanOrEqual(1000);
  });

  it("cuts a word that is longer than a line", () => {
    const text = "x".repeat(200);
    const { size, lines } = fitText({ ...room, text });
    expect(lines.join("")).toBe(text);
    expect(lines.every((line) => measure(line, size) <= 800)).toBe(true);
  });
});

describe("fitTogether", () => {
  const long = "I walk by faith and not by sight ".repeat(40).trim();
  const rows = (lines: string[][]) => lines.flat().length;

  it("sets everything at the size that suits it all", () => {
    const texts = ["I am healed", long.slice(0, 319)];
    const { size, lines } = fitTogether({ ...room, texts });
    expect(lines.map((part) => part.join(" "))).toEqual(texts);
    expect(rows(lines) * size * 1.3).toBeLessThanOrEqual(1000);
    expect(size).toBeLessThan(100);
  });

  it("cuts the long ones when there isn't room, and keeps the short ones whole", () => {
    const { size, lines } = fitTogether({ ...room, height: 400, texts: [long, "I am healed", long] });
    expect(size).toBe(30);
    expect(lines[1]).toEqual(["I am healed"]);
    expect(lines[0].at(-1)).toMatch(/…$/);
    expect(lines[2].at(-1)).toMatch(/…$/);
    expect(rows(lines)).toBe(10);
  });

  it("has nothing to say about nothing", () => {
    expect(fitTogether({ ...room, texts: [] }).lines).toEqual([]);
  });
});
