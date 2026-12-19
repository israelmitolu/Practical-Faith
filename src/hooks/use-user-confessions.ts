import { useCallback, useEffect, useMemo, useState } from "react";
import {
  readConfessions,
  subscribeToSaved,
  writeConfessions,
} from "@/lib/storage";
import type { UserConfession } from "@/lib/types";

/**
 * The confessions someone has written. Components go through this hook and never
 * touch storage themselves. Sync with an account happens behind it. Each action returns
 * false if it could not be saved.
 */
export const useUserConfessions = () => {
  const [confessions, setConfessions] = useState(readConfessions);

  useEffect(() => subscribeToSaved(() => setConfessions(readConfessions())), []);

  // Read before every write, so another open tab's changes are not overwritten.
  const change = useCallback(
    (next: (current: UserConfession[]) => UserConfession[]) => {
      const updated = next(readConfessions());
      if (!writeConfessions(updated)) return false;
      setConfessions(updated);
      return true;
    },
    []
  );

  /** Returns the new confession's id, or null if it could not be saved. */
  const add = useCallback(
    (text: string, categories: string[]) => {
      const id = crypto.randomUUID();
      // Asks the browser not to clear this data when the device runs low on space.
      void navigator.storage?.persist?.();
      const added = change((current) => [
        ...current,
        {
          id,
          text: text.trim(),
          categories,
          createdAt: new Date().toISOString(),
        },
      ]);
      return added ? id : null;
    },
    [change]
  );

  const update = useCallback(
    (id: string, text: string, categories: string[]) =>
      change((current) =>
        current.map((c) => (c.id === id ? { ...c, text: text.trim(), categories } : c))
      ),
    [change]
  );

  const remove = useCallback(
    (id: string) => change((current) => current.filter((c) => c.id !== id)),
    [change]
  );

  const restore = useCallback(
    (confession: UserConfession) =>
      change((current) =>
        [...current.filter((c) => c.id !== confession.id), confession].sort(
          (a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? "")
        )
      ),
    [change]
  );

  const newestFirst = useMemo(() => [...confessions].reverse(), [confessions]);

  return { confessions: newestFirst, add, update, remove, restore };
};
