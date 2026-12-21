import { AddIcon } from "@/components/icons";
import { useScrollState } from "@/hooks/use-scroll-state";
import { cn } from "@/lib/utils";

/**
 * Writing a confession, floating in the corner of the main pages. While the list scrolls down it
 * tucks in to only the pencil, so it covers less, and says what it does again on the
 * way back up.
 */
export const WriteButton = ({ onWrite }: { onWrite: () => void }) => {
  const { down } = useScrollState();

  return (
    <button
      type="button"
      onClick={onWrite}
      aria-label="Write a confession"
      className="write-fab group fixed right-4 z-30 flex h-14 items-center rounded-full bg-primary px-3.5 text-primary-foreground shadow-[0_12px_28px_-10px_rgb(var(--primary)/0.7)] transition-[transform,box-shadow] duration-200 animate-in fade-in-0 zoom-in-75 hover:shadow-[0_16px_32px_-10px_rgb(var(--primary)/0.8)] active:scale-95 motion-reduce:animate-none md:right-8"
    >
      <AddIcon className="h-7 w-7 shrink-0 transition-transform duration-200 group-hover:-rotate-12 group-active:rotate-6" />
      <span
        aria-hidden="true"
        className={cn(
          "overflow-hidden whitespace-nowrap text-base font-semibold transition-[max-width,margin,opacity] duration-300 ease-out motion-reduce:transition-none",
          down ? "ml-0 max-w-0 opacity-0" : "ml-2 mr-1.5 max-w-[5rem] opacity-100"
        )}
      >
        Write
      </span>
    </button>
  );
};
