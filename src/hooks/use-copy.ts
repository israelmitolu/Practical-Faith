import { useState } from "react";
import { toast } from "@/components/ui/sonner";
import { getShareText } from "@/lib/share";
import type { Confession } from "@/lib/types";

/** Copies a confession's words. `copied` is true for a moment afterwards. */
export const useCopy = (confession: Confession) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getShareText(confession));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Please try again.");
    }
  };
  return { copied, copy };
};
