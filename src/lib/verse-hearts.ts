import { getAccount, subscribeToAccount } from "./account";
import { call, makeHearting, read, store } from "./remote";
import { readSetting, writeSetting } from "./storage";

/*
 * Hearts on what comes with the app. The ones someone gives are also their saved list, so
 * they're kept on the device too, for reading offline.
 */

const readMine = (): string[] => {
  try {
    const saved: unknown = JSON.parse(readSetting("hearted") || "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
};

export const verseHearts = store({
  /** False until the database has answered, and for good if it isn't set up for this. */
  isOn: false,
  counts: {} as Partial<Record<string, number>>,
  /** The ones they've hearted, latest first. */
  mine: readMine(),
});

const setMine = (mine: string[]) => {
  writeSetting("hearted", JSON.stringify(mine));
  verseHearts.set({ mine });
};

/** Where one taken back goes if they change their mind, instead of the top. */
const putBack = new Map<string, number>();

const show = (id: string, hearted: boolean) => {
  const { mine, counts } = verseHearts.get();
  if (mine.includes(id) === hearted) return;
  verseHearts.set({ counts: { ...counts, [id]: (counts[id] ?? 0) + (hearted ? 1 : -1) } });
  const at = putBack.get(id) ?? 0;
  putBack.delete(id);
  setMine(
    hearted ? [...mine.slice(0, at), id, ...mine.slice(at)] : mine.filter((other) => other !== id)
  );
};

const hearting = makeHearting({
  send: (id, hearted) => call<number>("heart_verse", { verse: id, hearted }),
  show,
  settle: (id, _, hearts) =>
    verseHearts.set({ counts: { ...verseHearts.get().counts, [id]: hearts } }),
});

let reading = 0;

/** Hearts one, or takes it back. `at` puts one back where it was in their list. */
export const heartVerse = async (id: string, at?: number) => {
  if (at !== undefined) putBack.set(id, at);
  // An answer that's on its way was written before this.
  reading++;
  try {
    await hearting(id, verseHearts.get().mine.includes(id));
  } finally {
    reading++;
  }
};

export const refreshVerseHearts = async () => {
  const turn = ++reading;
  try {
    const { counts, mine } = await read<{ counts: Record<string, number>; mine: string[] }>(
      "verse_hearts"
    );
    if (turn !== reading) return;
    verseHearts.set({ isOn: true, counts });
    if (getAccount().email) setMine(mine);
  } catch {
    // Offline, or not set up. What's on the device is still there to read.
  }
};

export const startVerseHearts = () => {
  let who = getAccount().email;
  subscribeToAccount(() => {
    const { email } = getAccount();
    if (email === who) return;
    who = email;
    verseHearts.set({ mine: email ? readMine() : [] });
    if (verseHearts.isFollowed()) void refreshVerseHearts();
  });
};
