import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/ui/sonner";
import { readMarks, subscribeToSaved, writeMarks } from "@/lib/storage";
import type { VerseMark } from "@/lib/marks";

/** What someone has highlighted and noted. `change` returns false if it couldn't be saved. */
export const useMarks = () => {
  const [marks, setMarks] = useState(readMarks);
  useEffect(() => subscribeToSaved(() => setMarks(readMarks())), []);

  const change = useCallback((next: (current: VerseMark[]) => VerseMark[]) => {
    // Read before every write, so another open tab's changes are not overwritten.
    const updated = next(readMarks());
    if (!writeMarks(updated)) {
      toast.error("Couldn't save that. This device may be out of space.");
      return false;
    }
    // Asks the browser not to clear this data when the device runs low on space.
    void navigator.storage?.persist?.();
    setMarks(updated);
    return true;
  }, []);

  return { marks, change };
};
