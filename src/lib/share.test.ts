import { expect, it } from "vitest";
import { HOME } from "./address";
import { confessions } from "./data";
import { getShareText } from "./share";

it("shares a built-in confession with its scripture and a link", () => {
  const [confession] = confessions;
  expect(getShareText(confession)).toBe(
    `"${confession.text}" - ${confession.scripture}\n\n${HOME}`
  );
});

it("shares a personal confession without a missing scripture", () => {
  const text = getShareText({
    id: "1",
    text: "Line one\nLine two",
    categories: [],
    createdAt: "2025-05-01T08:00:00.000Z",
  });
  expect(text).toBe(`"Line one\nLine two"\n\n${HOME}`);
});
