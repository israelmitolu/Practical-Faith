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

it("shares a word for the year with its theme and scriptures", () => {
  const support = confessions.slice(0, 2);
  const [first, second] = support;
  const theme = { id: "t", text: "The Becoming", categories: [], createdAt: "" };
  expect(getShareText(theme, { title: "My word for 2027", support })).toBe(
    `My word for 2027: "The Becoming"\n\n"${first.text}" - ${first.scripture}\n\n"${second.text}" - ${second.scripture}\n\n${HOME}`
  );
});
