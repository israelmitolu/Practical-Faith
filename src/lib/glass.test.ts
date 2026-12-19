import { expect, it } from "vitest";
import { lensPixels } from "./glass";

it("bends inwards at the edges and leaves the middle alone", () => {
  const [width, height] = [60, 40];
  const pixels = lensPixels({ width, height, radius: 20, bezel: 10 });
  const at = (x: number, y: number) => [...pixels.slice((y * width + x) * 4).slice(0, 2)];

  expect(at(30, 20)).toEqual([128, 128]);
  expect(at(0, 20)[0]).toBeGreaterThan(200);
  expect(at(59, 20)[0]).toBeLessThan(60);
  expect(at(30, 0)[1]).toBeGreaterThan(200);
  expect(at(30, 39)[1]).toBeLessThan(60);
  // In a corner it goes both ways.
  expect(at(6, 6)[0]).toBeGreaterThan(160);
  expect(at(6, 6)[1]).toBeGreaterThan(160);
});
