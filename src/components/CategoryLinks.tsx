import { Link, useViewTransitionState } from "react-router-dom";
import { Mark } from "@/components/Mark";
import { categories } from "@/lib/data";
import type { CategoryOption } from "@/lib/types";
import { cn } from "@/lib/utils";

const CategoryLink = ({ value, label, compact }: CategoryOption & { compact: boolean }) => {
  const href = `/explore/${value}`;
  const opening = useViewTransitionState(href);

  return (
    <Link to={href} viewTransition className="group block rounded-md py-1">
      <span
        className={cn(
          "inline-block font-confession",
          compact
            ? "text-2xl"
            : "text-[2.5rem] leading-tight md:text-5xl md:leading-tight"
        )}
        style={opening ? { viewTransitionName: "page-mark" } : undefined}
      >
        <Mark category={value}>{label}</Mark>
      </span>
    </Link>
  );
};

/** Every category, tried out in its own ink like pens on a test sheet. */
export const CategoryLinks = ({ compact = false }: { compact?: boolean }) => (
  <ul
    className={
      compact
        ? "strip gap-x-5 lg:flex-wrap lg:gap-y-1"
        : "grid gap-x-10 gap-y-5 sm:grid-cols-2 md:gap-y-9 lg:grid-cols-3"
    }
  >
    {categories.map((category) => (
      <li key={category.value}>
        <CategoryLink {...category} compact={compact} />
      </li>
    ))}
  </ul>
);
