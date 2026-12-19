import { useEffect, useSyncExternalStore } from "react";
import { getVerses, loadVerses, subscribeToVerses } from "@/lib/verses";

/** Every passage in the app. Empty for a moment on a first visit. */
export const useVerses = () => {
  useEffect(() => void loadVerses(), []);
  return useSyncExternalStore(subscribeToVerses, getVerses);
};
