import { describe, expect, it } from "vitest";
import { contrast, ENOUGH, mix, shadeNeeded, shadeOf, type Rgb } from "./contrast";
import { INKS } from "./design";

const grey = (value: number): Rgb => [value, value, value];

describe("shadeNeeded", () => {
  it("leaves a picture alone when the words already stand out", () => {
    expect(shadeNeeded([grey(10), grey(30)], INKS.white.rgb, grey(0))).toBe(0);
  });

  it("makes every ink readable on every picture", () => {
    for (const ink of Object.values(INKS)) {
      for (let i = 0; i < 6 ** 3; i++) {
        const pixel: Rgb = [(i % 6) * 51, (Math.floor(i / 6) % 6) * 51, Math.floor(i / 36) * 51];
        const shade = shadeOf([pixel], ink.on);
        const amount = shadeNeeded([pixel], ink.rgb, shade);
        expect(contrast(mix(pixel, shade, amount), ink.rgb)).toBeGreaterThanOrEqual(ENOUGH);
      }
    }
  });

  it("goes by the hard parts of a picture, not its average", () => {
    const pixels = [...Array(80).fill(grey(0)), ...Array(20).fill(grey(255))];
    const shade = shadeOf(pixels, "dark");
    const amount = shadeNeeded(pixels, INKS.white.rgb, shade);
    expect(contrast(mix(grey(255), shade, amount), INKS.white.rgb)).toBeGreaterThanOrEqual(ENOUGH);
  });
});
