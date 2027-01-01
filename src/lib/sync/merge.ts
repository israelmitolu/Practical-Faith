import { byTime, type VerseMark } from "@/lib/marks";
import type { UserConfession } from "@/lib/types";

/** Everything that follows someone from device to device. */
export interface Saved {
  confessions: UserConfession[];
  days: string[];
  name: string;
  avatar: string;
  /**
   * Their word for the year. Undefined where it couldn't be kept: in an account without the
   * column for it, or in what an older version of the app saved.
   */
  word?: string;
  /** What they've highlighted and noted in their Bible. Undefined in the same cases. */
  marks?: VerseMark[];
}

/** What has to change in the account to match the result. */
export interface Changes {
  saveConfessions: UserConfession[];
  removeConfessions: string[];
  addDays: string[];
  removeDays: string[];
  profile: { name: string; avatar: string } | null;
  word: string | null;
  saveMarks: VerseMark[];
  removeMarks: string[];
}

const same = (a?: UserConfession, b?: UserConfession) =>
  a === b ||
  (!!a &&
    !!b &&
    a.text === b.text &&
    a.categories.join("\n") === b.categories.join("\n"));

/** By id. Should two ever share one, the second gets a new id, not the bin. */
const byId = (confessions: UserConfession[]) => {
  const map = new Map<string, UserConfession>();
  for (const confession of confessions) {
    const id = map.has(confession.id) ? crypto.randomUUID() : confession.id;
    // The first version of the app didn't always save a date.
    map.set(id, { ...confession, id, createdAt: confession.createdAt ?? "" });
  }
  return map;
};

/** Whichever side changed since the last sync. This device wins if both did. */
const pick = (local: string, last: string | undefined, remote: string) => {
  if (last === undefined) return remote || local;
  return local === last ? remote : local;
};

/** As above, except that the first time, the word for the later year is kept. */
const pickWord = (local = "", last: string | undefined, remote: string | undefined) => {
  if (remote === undefined) return local;
  if (last !== undefined) return pick(local, last, remote);
  return remote.slice(0, 4) >= local.slice(0, 4) ? remote : local;
};

const sameMark = (a?: VerseMark, b?: VerseMark) =>
  a === b || (!!a && !!b && a.colour === b.colour && a.note === b.note);

/** Changed in both places. The colour is this device's; a note is never dropped. */
const joinMarks = (local: VerseMark, last: VerseMark | undefined, remote: VerseMark) => {
  const colour = last
    ? pick(local.colour, last.colour, remote.colour)
    : local.colour || remote.colour;
  const [ours, theirs, before] = [local.note, remote.note, last?.note ?? ""];
  const note =
    ours === before || theirs.includes(ours)
      ? theirs
      : theirs === before || ours.includes(theirs)
        ? ours
        : `${theirs}\n\n${ours}`;
  return { ...local, colour, note };
};

const mergeMarks = (local: VerseMark[], last?: VerseMark[], remote?: VerseMark[]) => {
  const saveMarks: VerseMark[] = [];
  const removeMarks: string[] = [];
  if (!remote) return { marks: local, saveMarks, removeMarks };

  const [here, before, there] = [local, last ?? [], remote].map(
    (marks) => new Map(marks.map((mark) => [mark.id, mark]))
  );
  const marks: VerseMark[] = [];
  const save = (mark: VerseMark) => {
    marks.push(mark);
    saveMarks.push(mark);
  };
  for (const id of new Set([...here.keys(), ...there.keys()])) {
    const [l, b, r] = [here.get(id), before.get(id), there.get(id)];
    if (r && (sameMark(l, r) || sameMark(l, b) || !l)) {
      // Taken off here, and left as it was there.
      if (!l && b && sameMark(r, b)) removeMarks.push(id);
      else marks.push(r);
    } else if (l && !r) {
      if (!sameMark(l, b)) save(l);
    } else if (l && r) save(sameMark(r, b) ? l : joinMarks(l, b, r));
  }
  return { marks: marks.sort(byTime), saveMarks, removeMarks };
};

/**
 * Combines what is on this device with what is in the account. `last` is what both
 * held after the previous sync, which tells "deleted here" from "added there". It is
 * null the first time, when nothing may be treated as deleted.
 *
 * Words someone wrote are never dropped: a confession changed in two places is kept
 * twice, and an edit beats a deletion.
 */
export const merge = (local: Saved, last: Saved | null, remote: Saved) => {
  const here = byId(local.confessions);
  const before = byId(last?.confessions ?? []);
  const there = byId(remote.confessions);
  const confessions: UserConfession[] = [];
  const saveConfessions: UserConfession[] = [];
  const removeConfessions: string[] = [];

  const keep = (confession: UserConfession, save = false) => {
    confessions.push(confession);
    if (save) saveConfessions.push(confession);
  };

  for (const id of new Set([...here.keys(), ...there.keys()])) {
    const [l, b, r] = [here.get(id), before.get(id), there.get(id)];
    if (same(l, r)) keep(l!);
    else if (same(l, b)) {
      if (r) keep(r);
    } else if (same(r, b)) {
      if (l) keep(l, true);
      else removeConfessions.push(id);
    } else if (!l) keep(r!);
    else if (!r) keep(l, true);
    else {
      keep(r);
      keep({ ...l, id: crypto.randomUUID() }, true);
    }
  }
  confessions.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const [daysHere, daysBefore, daysThere] = [
    new Set(local.days),
    new Set(last?.days),
    new Set(remote.days),
  ];
  const days: string[] = [];
  const addDays: string[] = [];
  const removeDays: string[] = [];
  for (const day of new Set([...daysHere, ...daysThere])) {
    if (daysHere.has(day)) {
      if (daysThere.has(day)) days.push(day);
      else if (!daysBefore.has(day)) {
        days.push(day);
        addDays.push(day);
      }
    } else if (daysBefore.has(day)) removeDays.push(day);
    else days.push(day);
  }
  days.sort();

  const name = pick(local.name, last?.name, remote.name);
  const avatar = pick(local.avatar, last?.avatar, remote.avatar) || local.avatar;

  const word = pickWord(local.word, last?.word, remote.word);

  const { marks, saveMarks, removeMarks } = mergeMarks(
    local.marks ?? [],
    last?.marks,
    remote.marks
  );

  const result: Saved = { confessions, days, name, avatar, word, marks };
  const changes: Changes = {
    saveConfessions,
    removeConfessions,
    addDays,
    removeDays,
    profile:
      name === remote.name && avatar === remote.avatar ? null : { name, avatar },
    word: remote.word === undefined || word === remote.word ? null : word,
    saveMarks,
    removeMarks,
  };
  return { result, changes };
};
