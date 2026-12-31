import { AddIcon } from "@/components/icons";

/**
 * Writing a confession, floating in the corner of the main pages. It's glass, like the tab
 * bar under it, so that it doesn't compete with what the page itself asks for.
 */
export const WriteButton = ({ onWrite }: { onWrite: () => void }) => (
  <button
    type="button"
    onClick={onWrite}
    aria-label="Write a confession"
    data-tip="Write"
    className="write-fab glass group fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 animate-in fade-in-0 zoom-in-75 active:scale-95 motion-reduce:animate-none md:right-8"
  >
    <AddIcon className="h-7 w-7 transition-transform duration-200 group-hover:-rotate-12 group-active:rotate-6" />
  </button>
);
