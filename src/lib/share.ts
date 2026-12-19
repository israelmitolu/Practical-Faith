import { isBuiltIn, type Confession } from "./types";

export const APP_URL = "https://practical-faith.mitolu.dev";

/** The confession, its scripture when it has one, and a link back to the app. */
export const getShareText = (confession: Confession): string => {
  const quote = `"${confession.text}"`;
  const body = isBuiltIn(confession)
    ? `${quote} - ${confession.scripture}`
    : quote;
  return `${body}\n\n${APP_URL}`;
};
