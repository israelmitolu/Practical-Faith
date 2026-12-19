import { Link, useViewTransitionState } from "react-router-dom";
import { Mark } from "@/components/Mark";
import { categories } from "@/lib/data";
import type { CategoryOption } from "@/lib/types";

const CategoryLink = ({ value, label, description }: CategoryOption) => {
  const href = `/explore/${value}`;
  const opening = useViewTransitionState(href);

  return (
    <Link to={href} viewTransition className="group block rounded-md py-1">
      <span
        className="inline-block font-confession text-[2.5rem] leading-tight md:text-5xl md:leading-tight"
        style={opening ? { viewTransitionName: "page-mark" } : undefined}
      >
        <Mark category={value}>{label}</Mark>
      </span>
      <span className="mt-2 block text-muted-foreground">{description}</span>
    </Link>
  );
};

/** Every category, tried out in its own ink like pens on a test sheet. */
export const CategoryLinks = () => (
  <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 md:gap-y-12 lg:grid-cols-3">
    {categories.map((category) => (
      <li key={category.value}>
        <CategoryLink {...category} />
      </li>
    ))}
  </ul>
);
