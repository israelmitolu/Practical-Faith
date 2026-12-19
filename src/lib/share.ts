import { HOME } from "./address";
import { plain } from "./rich-text";
import { isBuiltIn, type Confession } from "./types";

/** The confession, its scripture when it has one, and a link back to the app. */
export const getShareText = (confession: Confession): string => {
  const quote = `"${plain(confession.text)}"`;
  const body = isBuiltIn(confession)
    ? `${quote} - ${confession.scripture}`
    : quote;
  return `${body}\n\n${HOME}`;
};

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
