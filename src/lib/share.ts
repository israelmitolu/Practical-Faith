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
