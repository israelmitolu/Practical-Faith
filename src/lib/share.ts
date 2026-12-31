import { HOME } from "./address";
import { plain } from "./rich-text";
import { isBuiltIn, type Confession } from "./types";

const quote = (confession: Confession) => {
  const words = `"${plain(confession.text)}"`;
  return isBuiltIn(confession) ? `${words} - ${confession.scripture}` : words;
};

/** What goes with a confession when it's a word for the year. */
export interface Around {
  /** A line over the words, such as "My word for 2027". */
  title?: string;
  /** What's under them, in smaller letters. */
  support?: Confession;
}

/** The confession, its scripture when it has one, and a link back to the app. */
export const getShareText = (confession: Confession, { title, support }: Around = {}): string =>
  [
    title ? `${title}: ${quote(confession)}` : quote(confession),
    ...(support ? [quote(support)] : []),
    HOME,
  ].join("\n\n");

/** Where the words can go from a browser that has no share sheet of its own. */
export const SHARE_TO = [
  {
    label: "WhatsApp",
    address: (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`,
  },
  {
    label: "Telegram",
    // It puts the link first, so it isn't needed in the words as well.
    address: (text: string) =>
      `https://t.me/share/url?url=${encodeURIComponent(HOME)}&text=${encodeURIComponent(text.replace(HOME, "").trim())}`,
  },
  {
    label: "X",
    address: (text: string) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`,
  },
];
