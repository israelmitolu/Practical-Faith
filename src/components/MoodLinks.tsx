import { Link, useViewTransitionState } from "react-router-dom";
import { MoodFace } from "@/components/MoodFace";
import { moodOptions } from "@/lib/data";
import type { MoodOption } from "@/lib/types";

const MoodLink = ({ value, label }: MoodOption) => {
  const href = `/explore/feeling/${value}`;
  const opening = useViewTransitionState(href);
  return (
    <Link
      to={href}
      viewTransition
      className="hand group flex flex-col items-center gap-2 rounded-2xl px-1 py-3 text-[length:min(1rem,calc(4vw*var(--fit-words,1)))] font-medium transition-colors hover:bg-accent/70"
    >
      <span style={opening ? { viewTransitionName: "page-mark" } : undefined}>
        <MoodFace mood={value} className="w-[60px] md:w-16" />
      </span>
      {label}
    </Link>
  );
};

/** Every feeling, each leading to the confessions that speak to it. */
export const MoodLinks = () => (
  <ul className="-mx-2 grid grid-cols-3 gap-y-1">
    {moodOptions.map((mood) => (
      <li key={mood.value}>
        <MoodLink {...mood} />
      </li>
    ))}
  </ul>
);
