import { describe, expect, it } from "vitest";
import { addInk, coverage, seedFrom, strokePath, type Line } from "./marker";

const line: Line = { left: 10, right: 110, y: 20, height: 30 };

describe("ink", () => {
  it("stays on the words", () => {
    expect(addInk(null, line, -50, 60)).toEqual({ from: 10, to: 60 });
    expect(addInk(null, line, 200, 300)).toBeNull();
  });

  it("grows either way and never shrinks", () => {
    const ink = addInk(null, line, 40, 60);
    expect(addInk(ink, line, 60, 90)).toEqual({ from: 40, to: 90 });
    expect(addInk(ink, line, 45, 20)).toEqual({ from: 20, to: 60 });
    expect(addInk(ink, line, 45, 50)).toEqual(ink);
  });

  it("measures how much is marked", () => {
    const lines = [line, line];
    expect(coverage(lines, [null, null])).toBe(0);
    expect(coverage(lines, [{ from: 10, to: 110 }, null])).toBe(0.5);
    expect(coverage([], [])).toBe(0);
  });
});

describe("strokes", () => {
  const stroke = { from: 0, to: 200, y: 20, height: 30, seed: seedFrom("peace") };

  it("look the same every time", () => {
    expect(strokePath(stroke)).toBe(strokePath({ ...stroke }));
    expect(strokePath(stroke)).not.toBe(strokePath({ ...stroke, seed: 3 }));
  });

  it("draw nothing without length, and no broken numbers", () => {
    expect(strokePath({ ...stroke, to: 0 })).toBe("");
    expect(strokePath({ ...stroke, to: 1 })).not.toContain("NaN");
  });
});
