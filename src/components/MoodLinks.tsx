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
        <MoodFace mood={value} className={compact ? "w-14" : "w-[4.75rem] md:w-[5.25rem]"} />
      </span>
      <span className="decoration-2 underline-offset-4 group-hover:underline">
        {label}
      </span>
    </Link>
  );
};

/**
 * Every mood, each linking to the confessions that speak to it. Compact is for beside the
 * feed, and on phones it's a row that scrolls sideways.
 */
export const MoodLinks = ({ compact = false }: { compact?: boolean }) => {
  const fade = useEdgeFade<HTMLUListElement>();
  return (
    <ul
      ref={compact ? fade : undefined}
      className={
        compact
          ? "strip edge-fade gap-x-4 lg:grid lg:grid-cols-3 lg:gap-x-0 lg:gap-y-3"
          : "grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 sm:gap-y-6 lg:flex lg:justify-between"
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
