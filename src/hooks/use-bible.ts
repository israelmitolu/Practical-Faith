import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  getShelf,
  loadBook,
  onShelf,
  parsePassageId,
  readPassage,
  subscribeToShelf,
  type Book,
  type Reference,
} from "@/lib/bible";
import type { Version, VersionId } from "@/lib/versions";
import { borrowChapter, type Borrowed } from "@/lib/youversion";

/** A book's chapters: undefined until they're here, and null if they couldn't be fetched. */
export const useBook = (book: Book | undefined, version: VersionId = "bsb") => {
  const shelf = useSyncExternalStore(subscribeToShelf, getShelf);
  const slug = book?.slug;
  useEffect(() => {
    if (slug) void loadBook(slug, version);
  }, [slug, version]);
  return slug ? shelf.get(onShelf(slug, version)) : undefined;
};

/**
 * A chapter of any version: undefined until it's here, and null if it couldn't be fetched.
 * `credit` is what a publisher asks to have shown with it.
 */
export const useChapter = (reference: Reference, version: Version) => {
  const { book, chapter } = reference;
  const isLent = version.youversion !== undefined;
  const own = useBook(isLent ? undefined : book, version.id as VersionId);

  const [attempt, setAttempt] = useState(0);
  const [borrowed, setBorrowed] = useState<{ version: Version; answer: Borrowed | null }>();
  useEffect(() => {
    if (!isLent) return;
    let current = true;
    const show = (answer: Borrowed | null) => current && setBorrowed({ version, answer });
    borrowChapter(version, { book, chapter }).then(show, () => show(null));
    return () => {
      current = false;
    };
  }, [isLent, version, book, chapter, attempt]);

  const retry = () => {
    if (!isLent) return void loadBook(book.slug, version.id as VersionId);
    setBorrowed(undefined);
    setAttempt((n) => n + 1);
  };
  const answer: Borrowed | null | undefined = isLent
    ? borrowed?.version === version
      ? borrowed.answer
      : undefined
    : own && { chapters: own, credit: "" };
  return { answer, retry };
};

const NONE: string[] = [];

/** The passages among some ids, once their books are here. Others are left out. */
export const usePassages = (ids: string[] = NONE, version: VersionId = "bsb") => {
  const shelf = useSyncExternalStore(subscribeToShelf, getShelf);
  useEffect(() => {
    for (const id of ids) {
      const book = parsePassageId(id)?.book;
      if (book) void loadBook(book.slug, version);
    }
  }, [ids, version]);
  return useMemo(
    () =>
      ids.flatMap((id) => {
        const reference = parsePassageId(id);
        const chapters = reference && shelf.get(onShelf(reference.book.slug, version));
        return (chapters && readPassage(chapters, reference, version)) ?? [];
      }),
    [ids, shelf, version]
  );
};
