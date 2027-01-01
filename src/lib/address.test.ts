import { describe, expect, it } from "vitest";
import { unpack } from "./address";
import type { Saved } from "./sync/merge";

const c = (id: string) => ({ id, text: `text ${id}`, categories: [], createdAt: id });
const saved = (part: Partial<Saved> = {}): Saved => ({
  confessions: [],
  days: [],
  name: "",
  avatar: "",
  word: "",
  marks: [],
  ...part,
});
const pack = (value: unknown) => `#moved=${encodeURIComponent(JSON.stringify(value))}`;

describe("moving from an old address", () => {
  const old = saved({ confessions: [c("1")], days: ["2026-12-19"], name: "Ọlá 🙌", avatar: "x", word: "2027 joshua-1-9", marks: [{ id: "john-3:16", colour: "pink", note: "So loved", at: "1" }] });

  it("brings everything to an empty address", () => {
    expect(unpack(pack(old), null, saved())?.result).toEqual(old);
  });

  it("adds to what is already there, and keeps the name in use", () => {
    const here = saved({ confessions: [c("2")], name: "Ada", avatar: "y" });
    expect(unpack(pack(old), null, here)?.result).toMatchObject({
      confessions: [c("1"), c("2")],
      name: "Ada",
      avatar: "y",
    });
  });

  it("doesn't bring back something deleted since the last trip", () => {
    expect(unpack(pack(old), old, saved({ name: "Ada" }))?.result).toMatchObject({
      confessions: [],
      days: [],
      name: "Ada",
    });
  });

  it("ignores anything it can't read", () => {
    for (const bad of ["#moved=%", "#moved={", pack(null), pack({ ...old, confessions: [1] }), pack({ ...old, word: 1 }), pack({ ...old, marks: [1] })]) {
      expect(unpack(bad, null, saved())).toBeNull();
    }
  });
});
