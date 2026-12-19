import { useEffect, useSyncExternalStore } from "react";
import { feed, ownPosts, refreshFeed } from "@/lib/posts";

/** The latest public posts. Asks for new ones each time a page that shows them opens. */
export const useFeed = () => {
  useEffect(() => void refreshFeed(), []);
  return useSyncExternalStore(feed.subscribe, feed.get);
};

/** Which of someone's confessions are public, and how that's going. */
export const useOwnPosts = () => useSyncExternalStore(ownPosts.subscribe, ownPosts.get);
