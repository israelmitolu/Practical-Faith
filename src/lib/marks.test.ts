import { describe, expect, it } from "vitest";
import { parseReference } from "./bible";
import { highlightsIn, jot, noteId, notesIn, paint, type VerseMark } from "./marks";

const at = (typed: string) => parseReference(typed)!;
const mark = (id: string, part: Partial<VerseMark> = {}): VerseMark => ({
  id,
  colour: "",
  note: "",
  at: "2027-01-01T08:00:00.000Z",
  ...part,
});

describe("highlighting", () => {
  it("colours each verse, changes some, and takes them off", () => {
    let marks = paint([], at("John 15:5-7"), "yellow");
    expect(marks.map(({ id }) => id)).toEqual(["john-15:5", "john-15:6", "john-15:7"]);
    marks = paint(marks, at("John 15:6"), "blue");
    expect(highlightsIn(marks).map(({ id, colour }) => `${id} ${colour}`).sort()).toEqual([
      "john-15:5 yellow",
      "john-15:6 blue",
      "john-15:7 yellow",
    ]);
    expect(paint(marks, at("John 15:5-7"), "")).toEqual([]);
  });

  it("keeps the note when the colour goes, and the colour when the note goes", () => {
    const marks = jot(paint([], at("Psalm 23:1"), "green"), "psalm-23:1", " He leads me ");
    expect(paint(marks, at("Psalm 23:1"), "")).toMatchObject([
      { id: "psalm-23:1", colour: "", note: "He leads me" },
    ]);
    expect(jot(marks, "psalm-23:1", "")).toMatchObject([{ colour: "green", note: "" }]);
  });

  it("joins verses that run on, but not across a gap, a colour or a chapter", () => {
    const yellow = { colour: "yellow" };
    const marks = [
      mark("john-1:9", yellow),
      mark("john-1:10", yellow),
      mark("john-1:12", yellow),
      mark("john-1:13", { colour: "pink" }),
      mark("john-10:11", yellow),
      mark("1-john-1:11", yellow),
    ];
    expect(highlightsIn(marks).map(({ id }) => id).sort()).toEqual([
      "1-john-1:11",
      "john-10:11",
      "john-1:12",
      "john-1:13",
      "john-1:9-10",
    ]);
  });
});

describe("notes", () => {
  it("are about the verses that were picked, newest first", () => {
    expect(noteId(at("1 Corinthians 13:4-7"))).toBe("1-corinthians-13:4-7");
    expect(noteId(at("John 3:16"))).toBe("john-3:16");
    const notes = notesIn([
      mark("john-3:16", { note: "first", at: "2027-01-01T08:00:00.000Z" }),
      mark("john-3:17", { colour: "blue" }),
      mark("1-corinthians-13:4-7", { note: "second", at: "2027-01-02T08:00:00.000Z" }),
    ]);
    expect(notes.map(({ note }) => note)).toEqual(["second", "first"]);
    expect(notes[0].reference).toMatchObject({ chapter: 13, first: 4, last: 7 });
  });

  it("leaves out a place that isn't in the Bible", () => {
    expect(notesIn([mark("nowhere-1:1", { note: "x" })])).toEqual([]);
  });
});
