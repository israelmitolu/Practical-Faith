import { Link } from "react-router-dom";
import { moodOptions } from "@/lib/data";

/** Every feeling, each leading to the confessions that speak to it. */
export const MoodLinks = () => (
  <ul className="flex flex-wrap gap-2">
    {moodOptions.map(({ value, label }) => (
      <li key={value}>
        <Link
          to={`/explore/feeling/${value}`}
          className="flex h-11 items-center rounded-full bg-surface px-4 font-medium transition-colors hover:bg-accent"
        >
          {label}
        </Link>
      </li>
    ))}
  </ul>
);
