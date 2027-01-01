import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  getShelf,
  loadBook,
  parsePassageId,
  readPassage,
  subscribeToShelf,
  type Book,
} from "@/lib/bible";

/** A book's chapters: undefined until they're here, and null if they couldn't be fetched. */
export const useBook = (book: Book | undefined) => {
  const shelf = useSyncExternalStore(subscribeToShelf, getShelf);
  const slug = book?.slug;
  useEffect(() => {
    if (slug) void loadBook(slug);
  }, [slug]);
  return slug ? shelf.get(slug) : undefined;
};

const NONE: string[] = [];

/** The passages among some ids, once their books are here. Others are left out. */
export const usePassages = (ids: string[] = NONE) => {
  const shelf = useSyncExternalStore(subscribeToShelf, getShelf);
  useEffect(() => {
    for (const id of ids) {
      const book = parsePassageId(id)?.book;
      if (book) void loadBook(book.slug);
    }
  }, [ids]);
  return useMemo(
    () =>
      ids.flatMap((id) => {
        const reference = parsePassageId(id);
        const chapters = reference && shelf.get(reference.book.slug);
        return (chapters && readPassage(chapters, reference)) ?? [];
      }),
    [ids, shelf]
  );
};
