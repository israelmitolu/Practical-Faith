import { expect, it } from "vitest";
import { dayNumber, designFor } from "./design";
import { pictures, pictureUrl } from "./pictures";

it("has every size of every picture", () => {
  expect(new Set(pictures.map((p) => p.id)).size).toBe(pictures.length);
  for (const { id } of pictures) {
    const sizes = [216, 450, 1080].map((width) => pictureUrl(id, width));
    expect(sizes.every(Boolean)).toBe(true);
    expect(new Set(sizes).size).toBe(sizes.length);
  }
  expect(pictureUrl("paper", 1080)).toBeUndefined();
});

it("changes the picture and the font every day", () => {
  const pairs = new Set<string>();
  for (let day = 20_000; day < 20_000 + pictures.length * 4; day++) {
    const [today, tomorrow] = [designFor(day), designFor(day + 1)];
    expect(today.background).not.toBe(tomorrow.background);
    expect(today.font).not.toBe(tomorrow.font);
    pairs.add(`${today.background} ${today.font}`);
  }
  // Over four months, a picture rarely comes back in a font it has already had.
  expect(pairs.size).toBeGreaterThan(pictures.length * 3.5);
});

it("goes by the reader's own calendar", () => {
  const late = new Date(2026, 11, 19, 23, 59);
  expect(dayNumber(new Date(2026, 11, 20, 0, 1)) - dayNumber(late)).toBe(1);
});
