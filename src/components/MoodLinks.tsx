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
      className="group flex flex-col items-center gap-2 rounded-2xl py-2 font-medium max-[359px]:text-sm"
    >
      <span style={opening ? { viewTransitionName: "page-mark" } : undefined}>
        <MoodFace mood={value} className="w-[4.5rem] md:w-20" />
      </span>
      <span className="decoration-2 underline-offset-4 group-hover:underline">
        {label}
      </span>
    </Link>
  );
};

/** Every mood, each linking to the confessions that speak to it. */
export const MoodLinks = () => (
  <ul className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-5 lg:flex lg:justify-between">
    {moodOptions.map((mood) => (
      <li key={mood.value}>
        <MoodLink {...mood} />
      </li>
    ))}
  </ul>
);
