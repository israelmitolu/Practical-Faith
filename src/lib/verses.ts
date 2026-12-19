import type { BuiltInConfession } from "./types";

/*
 * Passages from the Berean Standard Bible. There are enough of them to slow the first visit,
 * so they're fetched once the page is up. scripts/build-verses.mjs writes the file.
 */

let verses: BuiltInConfession[] = [];
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

export const getVerses = () => verses;

export const subscribeToVerses = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const loadVerses = () =>
  (loading ??= import("./verses.json").then(
    (file) => {
      verses = file.default as BuiltInConfession[];
      listeners.forEach((listener) => listener());
    },
    () => {
      loading = null; // Offline, perhaps. Try again next time.
    }
  ));
