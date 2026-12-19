import { rulePath } from "@/lib/marker";

/** A line drawn across the page by hand. */
export const Rule = ({ seed = 1 }: { seed?: number }) => (
  <svg
    viewBox="0 0 500 4"
    preserveAspectRatio="none"
    className="block h-1 w-full text-input/70"
    aria-hidden="true"
  >
    <path
      d={rulePath(500, 2, seed)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);
