import { Link } from "react-router-dom";
import { moodOptions } from "@/lib/data";

/** Every mood, each linking to the confessions that speak to it. */
export const MoodSelector = () => (
  <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-9">
    {moodOptions.map((mood) => (
      <li key={mood.value}>
        <Link
          to={`/explore/feeling/${mood.value}`}
          className="flex h-full flex-col items-center rounded-md border border-divine-blue/20 bg-white/80 px-1 py-3 text-divine-blue shadow-sm transition-colors hover:bg-divine-blue/10"
        >
          <span className="mb-1 text-2xl" aria-hidden="true">
            {mood.emoji}
          </span>
          <span className="font-elegant text-sm font-semibold">
            {mood.label}
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
