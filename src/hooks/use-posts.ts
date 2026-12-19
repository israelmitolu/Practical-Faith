import { useEffect, useSyncExternalStore } from "react";
import { useApp } from "@/hooks/use-app";
import { counts, feedOf, ownPosts, refreshCounts, withOwnWords } from "@/lib/posts";

/**
 * The latest public posts, or those in a category. Asks for new ones each time a page
 * that shows them opens.
 */
export const useFeed = (within?: string) => {
  const feed = feedOf(within);
  useEffect(() => void feed.refresh(), [feed]);
  return { ...useSyncExternalStore(feed.subscribe, feed.get), feed };
};

/** The same, with their own words as they are on this device. For pages. */
export const usePosts = (within?: string) => {
  const { own } = useApp();
  const theirs = useOwnPosts();
  const feed = useFeed(within);
  return { ...feed, posts: withOwnWords(feed.posts, own.confessions, theirs, within) };
};

/** How many public posts each category has. */
export const usePostCounts = () => {
  useEffect(() => void refreshCounts(), []);
  return useSyncExternalStore(counts.subscribe, counts.get).of;
};

/** Which of someone's confessions are public, and how that's going. */
export const useOwnPosts = () => useSyncExternalStore(ownPosts.subscribe, ownPosts.get);
