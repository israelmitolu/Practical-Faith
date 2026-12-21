import { useEffect, useSyncExternalStore } from "react";
import { refreshVerseHearts, verseHearts } from "@/lib/verse-hearts";

export const useVerseHearts = () =>
  useSyncExternalStore(verseHearts.subscribe, verseHearts.get);

/** Asks for the latest hearts each time a page that shows them opens. */
export const useFreshVerseHearts = (areShown: boolean) => {
  useEffect(() => {
    if (areShown) void refreshVerseHearts();
  }, [areShown]);
};
