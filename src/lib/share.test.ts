import { expect, it } from "vitest";
import { confessions } from "./data";
import { APP_URL, getShareText } from "./share";

it("shares a built-in confession with its scripture and a link", () => {
  const [confession] = confessions;
  expect(getShareText(confession)).toBe(
    `"${confession.text}" - ${confession.scripture}\n\n${APP_URL}`
  );
});

it("shares a personal confession without a missing scripture", () => {
  const text = getShareText({
    id: "1",
    text: "Line one\nLine two",
    categories: [],
    createdAt: "2025-05-01T08:00:00.000Z",
  });
  expect(text).toBe(`"Line one\nLine two"\n\n${APP_URL}`);
});
