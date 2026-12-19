import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  readConfessedDays,
  readConfessions,
  writeConfessedDays,
  writeConfessions,
} from "./storage";

const saved = {
  id: "1",
  text: "God is faithful",
  categories: ["Healing"],
  createdAt: "2025-05-01T08:00:00.000Z",
};

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  });
});

describe("saved confessions", () => {
  it("reads back what was written", () => {
    expect(writeConfessions([saved])).toBe(true);
    expect(readConfessions()).toEqual([saved]);
  });

  it("starts empty", () => {
    expect(readConfessions()).toEqual([]);
  });

  it("survives unreadable data and keeps a copy of it", () => {
    store.set("confessions", "{oops");
    expect(readConfessions()).toEqual([]);
    expect(store.get("confessions:unreadable")).toBe("{oops");
  });

  it("keeps the good entries when one is broken, and keeps a copy", () => {
    const raw = JSON.stringify([saved, { id: 2 }, null]);
    store.set("confessions", raw);
    expect(readConfessions()).toEqual([saved]);
    expect(store.get("confessions:unreadable")).toBe(raw);
  });

  it("reports when the browser refuses to save", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    });
    expect(writeConfessions([saved])).toBe(false);
  });
});

describe("confessed days", () => {
  it("brings over the single day older versions saved", () => {
    store.set("confessed_on", "2026-12-19");
    expect(readConfessedDays()).toEqual(["2026-12-19"]);
    writeConfessedDays([]);
    expect(readConfessedDays()).toEqual([]);
  });

  it("ignores anything that isn't a day", () => {
    store.set("confessed_days", '["2026-12-18", 4, "soon", "2026-12-18"]');
    expect(readConfessedDays()).toEqual(["2026-12-18"]);
    store.set("confessed_days", "{oops");
    expect(readConfessedDays()).toEqual([]);
  });
});
