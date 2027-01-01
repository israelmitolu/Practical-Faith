import { Link, useViewTransitionState } from "react-router-dom";
import { useApp } from "@/hooks/use-app";
import { usePostCounts } from "@/hooks/use-posts";
import { useVerses } from "@/hooks/use-verses";
import { categories, countIn } from "@/lib/data";
import { topicPicture } from "@/lib/picture/topics";
import type { CategoryOption } from "@/lib/types";

const CategoryLink = ({ value, label, count }: CategoryOption & { count: number }) => {
  const href = `/explore/${value}`;
  const opening = useViewTransitionState(href);

  return (
    <Link
      to={href}
      viewTransition
      className="group relative isolate flex aspect-square transition-transform duration-300 ease-[cubic-bezier(0.3,1.6,0.45,1)] active:scale-[0.95] flex-col justify-end overflow-hidden rounded-2xl bg-[#15201b] p-3 text-white"
      style={opening ? { viewTransitionName: "page-mark" } : undefined}
    >
      <img
        src={topicPicture(value, 450)}
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
      />
      <span className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(0_0_0/0.72),rgb(0_0_0/0.5)_38%,rgb(0_0_0/0.08)_75%)]" />
      <span className="truncate text-[length:calc(min(1rem,4vw)*var(--fit-words,1))] font-semibold leading-tight">{label}</span>
      <span className="text-sm tabular-nums text-white/85">
        {count}
        <span className="sr-only"> to read</span>
      </span>
    </Link>
  );
};

/** Every topic, each on a picture of its own. */
export const CategoryLinks = () => {
  const { own } = useApp();
  const posts = usePostCounts();
  const verses = useVerses();

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(calc(6.2rem/var(--fit,1)),45%),1fr))] gap-2 md:gap-3">
      {categories.map((category) => (
        <li key={category.value}>
          <CategoryLink
            {...category}
            count={countIn(category.value, own.confessions, verses, posts[category.value]).all}
          />
        </li>
      ))}
    </ul>
  );
};
