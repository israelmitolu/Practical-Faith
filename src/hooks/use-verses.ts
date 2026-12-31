import { useEffect, useSyncExternalStore } from "react";
import { getVerses, loadVerses, subscribeToVerses } from "@/lib/verses";

/**
 * Every passage in the app. Empty for a moment on a first visit, and for as long as
 * `areNeeded` is false, unless something else has loaded them.
 */
export const useVerses = (areNeeded = true) => {
  useEffect(() => {
    if (areNeeded) void loadVerses();
  }, [areNeeded]);
  return useSyncExternalStore(subscribeToVerses, getVerses);
};
