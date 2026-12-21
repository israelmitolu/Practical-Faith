import { Link, useViewTransitionState } from "react-router-dom";
import { MoodFace } from "@/components/MoodFace";
import { useEdgeFade } from "@/hooks/use-edge-fade";
import { moodOptions } from "@/lib/data";
import type { MoodOption } from "@/lib/types";

const MoodLink = ({ value, label, compact }: MoodOption & { compact: boolean }) => {
  const href = `/explore/feeling/${value}`;
  const opening = useViewTransitionState(href);

  return (
    <Link
      to={href}
      viewTransition
      className="group flex flex-col items-center gap-2 rounded-2xl py-2 font-medium max-[359px]:text-sm"
    >
      <span style={opening ? { viewTransitionName: "page-mark" } : undefined}>
        <MoodFace mood={value} className={compact ? "w-14" : "w-16 sm:w-[4.5rem] md:w-20"} />
      </span>
      <span className="decoration-2 underline-offset-4 group-hover:underline">
        {label}
      </span>
    </Link>
  );
};

/**
 * Every mood, each linking to the confessions that speak to it. On phones they're a
 * row that scrolls sideways. Compact is for beside the feed.
 */
export const MoodLinks = ({ compact = false }: { compact?: boolean }) => {
  const fade = useEdgeFade<HTMLUListElement>();
  return (
    <ul
      ref={fade}
      className={
        compact
          ? "strip edge-fade gap-x-4 lg:grid lg:grid-cols-3 lg:gap-x-0 lg:gap-y-3"
          : "strip edge-fade gap-x-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-x-2 sm:gap-y-5 sm:px-0 lg:flex lg:justify-between"
      }
    >
      {moodOptions.map((mood) => (
        <li key={mood.value}>
          <MoodLink {...mood} compact={compact} />
        </li>
      ))}
    </ul>
  );
};
