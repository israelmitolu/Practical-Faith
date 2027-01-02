import { allBooks, findBySlug } from "./bible";

/** The tabs, in the order they're in along the bar. */
const TABS = ["/", "/explore", "/bible", "/profile"];

/** How far along the Bible a chapter's address is, or -1 for any other page. */
const chapterAt = (path: string) => {
  const [, slug, chapter] = /^\/bible\/([^/]+)\/(\d+)$/.exec(path) ?? [];
  const book = findBySlug(slug);
  return book ? allBooks.indexOf(book) * 200 + Number(chapter) : -1;
};

const depth = (path: string) => path.split("/").filter(Boolean).length;

/**
 * Which way the next page comes in from: the side its tab is on, or the side the next chapter
 * is on, "up" for going further in, and "back" for coming out again.
 */
export type Turn = "left" | "right" | "up" | "back";

export const turnOf = (from: string, to: string): Turn => {
  const between = (a: number, b: number) =>
    a >= 0 && b >= 0 && a !== b ? (b > a ? "right" : "left") : null;
  return (
    between(TABS.indexOf(from), TABS.indexOf(to)) ??
    between(chapterAt(from), chapterAt(to)) ??
    (depth(to) < depth(from) ? "back" : "up")
  );
};
