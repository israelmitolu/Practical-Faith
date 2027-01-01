import { describe, expect, it } from "vitest";
import type { UserConfession } from "@/lib/types";
import { merge, type Saved } from "./merge";

const c = (id: string, text: string) => ({
  id,
  text,
  categories: ["peace"],
  createdAt: `2025-05-0${id}T08:00:00.000Z`,
});
const saved = (part: Partial<Saved> = {}): Saved => ({
  confessions: [],
  days: [],
  name: "",
  avatar: "a",
  ...part,
});
const texts = (s: Saved) => s.confessions.map((x) => x.text);

/** What the account holds once the changes have been sent. */
const apply = (remote: Saved, { result }: ReturnType<typeof merge>): Saved => ({
  ...remote,
  ...result,
});

describe("confessions", () => {
  it("joins both sides the first time, and deletes nothing", () => {
    const { result, changes } = merge(
      saved({ confessions: [c("2", "here")] }),
      null,
      saved({ confessions: [c("1", "there")] })
    );
    expect(texts(result)).toEqual(["there", "here"]);
    expect(changes.saveConfessions.map((x) => x.id)).toEqual(["2"]);
    expect(changes.removeConfessions).toEqual([]);
  });

  it("tells a deletion from an addition", () => {
    const last = saved({ confessions: [c("1", "one"), c("2", "two")] });
    const here = saved({ confessions: [c("2", "two")] });
    const there = saved({ confessions: [c("1", "one"), c("2", "two"), c("3", "three")] });
    const { result, changes } = merge(here, last, there);
    expect(texts(result)).toEqual(["two", "three"]);
    expect(changes.removeConfessions).toEqual(["1"]);
    expect(changes.saveConfessions).toEqual([]);
  });

  it("takes an edit from whichever side made it", () => {
    const last = saved({ confessions: [c("1", "old")] });
    const edited = saved({ confessions: [c("1", "new")] });
    expect(texts(merge(edited, last, last).result)).toEqual(["new"]);
    expect(merge(edited, last, last).changes.saveConfessions).toHaveLength(1);
    expect(texts(merge(last, last, edited).result)).toEqual(["new"]);
    expect(merge(last, last, edited).changes.saveConfessions).toEqual([]);
  });

  it("keeps both when each side edited it", () => {
    const { result, changes } = merge(
      saved({ confessions: [c("1", "phone")] }),
      saved({ confessions: [c("1", "old")] }),
      saved({ confessions: [c("1", "laptop")] })
    );
    expect(texts(result)).toEqual(["laptop", "phone"]);
    expect(new Set(result.confessions.map((x) => x.id)).size).toBe(2);
    expect(changes.saveConfessions.map((x) => x.text)).toEqual(["phone"]);
  });

  it("lets an edit win over a deletion, either way round", () => {
    const last = saved({ confessions: [c("1", "old")] });
    const edited = saved({ confessions: [c("1", "new")] });
    expect(texts(merge(edited, last, saved()).result)).toEqual(["new"]);
    expect(texts(merge(saved(), last, edited).result)).toEqual(["new"]);
    expect(merge(saved(), last, edited).changes.removeConfessions).toEqual([]);
  });

  it("keeps two that share an id", () => {
    const { result } = merge(
      saved({ confessions: [c("1", "first"), c("1", "second")] }),
      null,
      saved()
    );
    expect(texts(result)).toEqual(["first", "second"]);
  });

  it("copes with entries that have no date", () => {
    const undated = { id: "9", text: "undated", categories: [] } as unknown as UserConfession;
    const { result } = merge(saved({ confessions: [c("1", "one"), undated] }), null, saved());
    expect(texts(result)).toEqual(["undated", "one"]);
  });

  it("settles: a second sync changes nothing, even if the first was cut off", () => {
    const last = saved({ confessions: [c("1", "old"), c("2", "two")], days: ["2026-12-01"] });
    const here = saved({ confessions: [c("1", "phone")], days: ["2026-12-02"], name: "Ada" });
    const there = saved({ confessions: [c("1", "laptop"), c("2", "two")], days: ["2026-12-01"] });
    const first = merge(here, last, there);
    const account = apply(there, first);
    for (const base of [last, first.result]) {
      const { result, changes } = merge(first.result, base, account);
      expect(result).toEqual(first.result);
      expect(changes).toEqual({
        saveConfessions: [],
        removeConfessions: [],
        addDays: [],
        removeDays: [],
        profile: null,
        word: null,
        saveMarks: [],
        removeMarks: [],
      });
    }
  });
});

describe("days and profile", () => {
  it("adds and removes days from both sides", () => {
    const last = saved({ days: ["2026-12-01", "2026-12-02"] });
    const { result, changes } = merge(
      saved({ days: ["2026-12-02", "2026-12-03"] }),
      last,
      saved({ days: ["2026-12-01", "2026-12-04"] })
    );
    expect(result.days).toEqual(["2026-12-03", "2026-12-04"]);
    expect(changes.addDays).toEqual(["2026-12-03"]);
    expect(changes.removeDays).toEqual(["2026-12-01"]);
  });

  it("uses the account's name on a new device, and keeps one typed before signing in", () => {
    const account = saved({ name: "Ada", avatar: "b" });
    expect(merge(saved(), null, account).result).toMatchObject({ name: "Ada", avatar: "b" });
    expect(merge(saved({ name: "Tobi" }), null, saved({ avatar: "" }))).toMatchObject({
      result: { name: "Tobi", avatar: "a" },
      changes: { profile: { name: "Tobi", avatar: "a" } },
    });
  });

  it("can clear a name", () => {
    const last = saved({ name: "Ada" });
    expect(merge(saved(), last, last).result.name).toBe("");
  });
});

describe("highlights and notes", () => {
  const m = (id: string, colour: string, note = "", at = "2027-01-01T08:00:00.000Z") => ({
    id,
    colour,
    note,
    at,
  });
  const join = (here: Saved["marks"], last: Saved["marks"] | null, there: Saved["marks"]) => {
    const before = last === null ? null : saved({ marks: last });
    const { result, changes } = merge(saved({ marks: here }), before, saved({ marks: there }));
    return { marks: result.marks, save: changes.saveMarks, remove: changes.removeMarks };
  };
  const one = m("john-3:16", "yellow");
  const two = m("psalm-23:1", "blue", "He leads me");

  it("joins both sides the first time, and deletes nothing", () => {
    expect(join([one], null, [two])).toEqual({ marks: [one, two], save: [one], remove: [] });
  });

  it("tells a deletion from an addition, on either side", () => {
    expect(join([two], [one, two], [one, two])).toEqual({
      marks: [two],
      save: [],
      remove: ["john-3:16"],
    });
    expect(join([one, two], [one, two], [two])).toEqual({ marks: [two], save: [], remove: [] });
  });

  it("lets a change win over a deletion", () => {
    const changed = m("john-3:16", "yellow", "So loved");
    expect(join([changed], [one], [])).toEqual({ marks: [changed], save: [changed], remove: [] });
    expect(join([], [one], [changed])).toEqual({ marks: [changed], save: [], remove: [] });
  });

  it("never drops a note written in two places", () => {
    const { marks, save } = join(
      [m("john-3:16", "pink", "phone")],
      [m("john-3:16", "yellow", "old")],
      [m("john-3:16", "yellow", "laptop")]
    );
    expect(marks).toMatchObject([{ colour: "pink", note: "laptop\n\nphone" }]);
    expect(save).toEqual(marks);
  });

  it("takes a colour from one side and a note from the other", () => {
    expect(
      join([m("john-3:16", "pink")], [one], [m("john-3:16", "yellow", "laptop")]).marks
    ).toMatchObject([{ colour: "pink", note: "laptop" }]);
  });

  it("settles, without repeating a joined note", () => {
    const here = [m("john-3:16", "pink", "phone"), two];
    const first = join(here, null, [m("john-3:16", "yellow", "laptop")]);
    for (const base of [null, here, first.marks!]) {
      expect(join(first.marks, base, first.marks)).toEqual({
        marks: first.marks,
        save: [],
        remove: [],
      });
    }
    // Cut off after it was sent, before this device heard.
    expect(join(here, null, first.marks).marks).toMatchObject([{ note: "laptop\n\nphone" }, two]);
  });

  it("stays on the device while the account has nowhere for it", () => {
    expect(join([one], undefined, undefined)).toEqual({ marks: [one], save: [], remove: [] });
    // And is sent, not deleted, once it has.
    expect(join([one], undefined, [])).toEqual({ marks: [one], save: [one], remove: [] });
  });
});

describe("the word for the year", () => {
  const [old, mine, theirs] = ["2026 faith-1", "2027 psalm-65-11", "2027 joshua-1-9"];
  const word = (local?: string, last?: string | null, remote?: string) => {
    const before = last === null ? null : saved({ word: last });
    const { result, changes } = merge(saved({ word: local }), before, saved({ word: remote }));
    return [result.word, changes.word];
  };

  it("follows whichever side changed it, and can be removed", () => {
    expect(word(mine, old, old)).toEqual([mine, mine]);
    expect(word(old, old, theirs)).toEqual([theirs, null]);
    expect(word("", old, old)).toEqual(["", ""]);
    expect(word(old, old, "")).toEqual(["", null]);
  });

  it("keeps the later year's the first time, and the account's for the same year", () => {
    expect(word("", null, theirs)).toEqual([theirs, null]);
    expect(word(mine, null, "")).toEqual([mine, mine]);
    expect(word(mine, null, old)).toEqual([mine, mine]);
    expect(word(mine, null, theirs)).toEqual([theirs, null]);
  });

  it("stays on the device while the account can't keep it, then goes up", () => {
    expect(word(mine, undefined, undefined)).toEqual([mine, null]);
    expect(word(mine, undefined, "")).toEqual([mine, mine]);
  });
});
