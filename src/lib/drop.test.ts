import { expect, it } from "vitest";
import { APART, neckPath, RADIUS, SNAP } from "./drop";

/** How thick the water is at its waist. */
const waist = (apart: number) => {
  const path = neckPath(100, apart, SNAP);
  if (!path) return 0;
  const [top, inTop] = [...path.matchAll(/[\d.]+ ([\d.]+)/g)].map(([, y]) => Number(y));
  return 2 * (RADIUS - (top * 0.25 + inTop * 0.75));
};

it("draws in the further the drop goes, and gives out before it's all the way", () => {
  const thick = [20, 35, 50, 60, 66, 71].map(waist);
  thick.forEach((now, i) => {
    expect(now).toBeGreaterThan(0);
    if (i) expect(now).toBeLessThan(thick[i - 1]);
  });
  expect(waist(SNAP)).toBe(0);
  // It has to go past where it rests to come away at all.
  expect(SNAP).toBeGreaterThan(APART);
});
