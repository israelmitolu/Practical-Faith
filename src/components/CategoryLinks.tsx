import { Link, useViewTransitionState } from "react-router-dom";
import { Mark } from "@/components/Mark";
import { useApp } from "@/hooks/use-app";
import { useEdgeFade } from "@/hooks/use-edge-fade";
import { usePostCounts } from "@/hooks/use-posts";
import { useVerses } from "@/hooks/use-verses";
import { categories, countIn } from "@/lib/data";
import type { CategoryOption } from "@/lib/types";
import { cn } from "@/lib/utils";

const CategoryLink = ({
  value,
  label,
  compact,
  count,
}: CategoryOption & { compact: boolean; count: number }) => {
  const href = `/explore/${value}`;
  const opening = useViewTransitionState(href);

  return (
    <Link to={href} viewTransition className="group block rounded-md py-1">
      <span
        className={cn(
          "inline-block font-confession",
          compact
            ? "text-2xl"
            : "text-[2rem] leading-tight md:text-5xl md:leading-tight"
        )}
        style={opening ? { viewTransitionName: "page-mark" } : undefined}
      >
        <Mark category={value}>{label}</Mark>
      </span>
      <span
        className={cn(
          // Keeps the hidden word inside the strip, or it widens the page.
          "relative ml-1.5 align-top tabular-nums text-muted-foreground",
          compact ? "text-sm" : "text-base md:text-lg"
        )}
      >
        {count}
        <span className="sr-only"> to read</span>
      </span>
    </Link>
  );
};

/** Every category, tried out in its own ink like pens on a test sheet. */
export const CategoryLinks = ({ compact = false }: { compact?: boolean }) => {
  const { own } = useApp();
  const posts = usePostCounts();
  const verses = useVerses();
  const fade = useEdgeFade<HTMLUListElement>();

  return (
    <ul
      ref={compact ? fade : undefined}
      className={
        compact
          ? "strip edge-fade gap-x-5 lg:flex-wrap lg:gap-y-1"
          : "grid gap-x-10 gap-y-5 sm:grid-cols-2 md:gap-y-9 lg:grid-cols-3"
      }
    >
      {categories.map((category) => (
        <li key={category.value}>
          <CategoryLink
            {...category}
            compact={compact}
            count={countIn(category.value, own.confessions, verses, posts[category.value]).all}
          />
        </li>
      ))}
    </ul>
  );
};
