import { Link } from "react-router-dom";
import { moodOptions } from "@/lib/data";

/** Every mood, each linking to the confessions that speak to it. */
export const MoodLinks = () => (
  <ul className="flex flex-wrap gap-2">
    {moodOptions.map((mood) => (
      <li key={mood.value}>
        <Link
          to={`/explore/feeling/${mood.value}`}
          className="flex h-11 items-center gap-2 rounded-full border border-input/60 bg-surface pl-3 pr-4 font-medium transition-colors hover:bg-accent"
        >
          <span className="text-xl" aria-hidden="true">
            {mood.emoji}
          </span>
          {mood.label}
        </Link>
      </li>
    ))}
  </ul>
);
