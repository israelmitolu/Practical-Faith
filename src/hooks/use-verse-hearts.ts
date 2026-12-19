import { useEffect, useState, useSyncExternalStore } from "react";
import { useAccount } from "@/hooks/use-account";
import { refreshVerseHearts, verseHearts } from "@/lib/verse-hearts";

export const useVerseHearts = () =>
  useSyncExternalStore(verseHearts.subscribe, verseHearts.get);

/** Asks for the latest hearts each time a page that shows them opens. */
export const useFreshVerseHearts = (areShown: boolean) => {
  useEffect(() => {
    if (areShown) void refreshVerseHearts();
  }, [areShown]);
};

/**
 * What someone has hearted, latest first. One they take back stays until they leave the
 * page, in case it was a slip.
 */
export const useHeartedList = () => {
  const { mine } = useVerseHearts();
  const { email } = useAccount();
  const [{ ids, whose }, setListed] = useState({ ids: mine, whose: email });
  const added = mine.filter((id) => !ids.includes(id));
  if (whose !== email) setListed({ ids: mine, whose: email });
  else if (added.length) setListed({ ids: [...added, ...ids], whose });
  return ids;
};
