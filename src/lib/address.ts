import { HOME } from "./home";
import { isVerseMark } from "./marks";
import { readSaved, writeSaved } from "./storage";
import { merge, type Saved } from "./sync/merge";

export { HOME };

/*
 * Addresses the app used to have. Browsers keep saved data per address, so these can't
 * be redirected by the host: the app has to open there once and bring the data along.
 * Moving again? Change HOME, and add the previous address here.
 */
const FORMER = ["https://practical-faith.mitolu.dev"];

const MARKER = "#moved=";
/** What came over last time, so a second trip doesn't bring back what was deleted. */
const MOVED_KEY = "moved";

/**
 * At an old address, goes to the same page at the new one with everything saved here.
 * It travels after the #, which browsers don't send to servers. Nothing is deleted from
 * the old address. Returns whether we're leaving.
 */
export const leaveFormerAddress = () => {
  if (!FORMER.includes(location.origin) || !navigator.onLine) return false;
  const saved = encodeURIComponent(JSON.stringify(readSaved()));
  location.replace(`${HOME}${location.pathname}${location.search}${MARKER}${saved}`);
  return true;
};

/** Combines what an old address sent with what's here. Null if it isn't readable. */
export const unpack = (hash: string, last: Saved | null, here: Saved) => {
  let sent: Saved;
  try {
    sent = JSON.parse(decodeURIComponent(hash.slice(MARKER.length)));
  } catch {
    return null;
  }
  const isText = (value: unknown) => typeof value === "string";
  const readable =
    Array.isArray(sent?.confessions) &&
    sent.confessions.every(
      (c) =>
        isText(c?.id) &&
        isText(c.text) &&
        Array.isArray(c.categories) &&
        c.categories.every(isText)
    ) &&
    Array.isArray(sent.days) &&
    sent.days.every(isText) &&
    isText(sent.name) &&
    isText(sent.avatar) &&
    // Left out by older versions.
    (sent.word === undefined || isText(sent.word)) &&
    (sent.marks === undefined ||
      (Array.isArray(sent.marks) && sent.marks.every(isVerseMark)));
  if (!readable) return null;
  // The old address is one side of a sync, and this one is the other.
  return { sent, result: merge(sent, last, here).result };
};

/** Unpacks what an old address sent. Returns true the first time there was something. */
export const arrive = () => {
  const { hash } = location;
  if (!hash.startsWith(MARKER)) return false;
  history.replaceState(history.state, "", location.pathname + location.search);
  // Only the old address may do this, not any link someone sends.
  if (!FORMER.some((origin) => document.referrer.startsWith(`${origin}/`))) return false;

  try {
    const last: Saved | null = JSON.parse(localStorage.getItem(MOVED_KEY) ?? "null");
    const unpacked = unpack(hash, last, readSaved());
    if (!unpacked) return false;
    const { sent, result } = unpacked;
    writeSaved(result);
    localStorage.setItem(MOVED_KEY, JSON.stringify(sent));
    return !last && (sent.confessions.length > 0 || sent.days.length > 0 || !!sent.name);
  } catch {
    // Storage is full or blocked. It's all still at the old address for next time.
    return false;
  }
};
