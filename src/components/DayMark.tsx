import { loopPath } from "@/lib/marker";

const SCRIBBLE = "M4.6 11.6 29.4 7.4 5.8 17.4 31 13.6 6 23.4 30.6 19.8 8.6 29 27 27";

/**
 * What's drawn behind a day: a scribble if it was confessed, a lighter, dotted one if grace
 * covered it, and a loop around today. In --mark. Its parent needs `relative` and `isolate`.
 */
export const DayMark = ({
  done,
  graced,
  today,
  seed = 0,
  drawn = true,
}: {
  done: boolean;
  graced: boolean;
  today: boolean;
  seed?: number;
  /** Whether the scribble draws itself as it appears. */
  drawn?: boolean;
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="absolute inset-0 -z-10 overflow-visible"
    aria-hidden="true"
  >
    {done && (
      <path
        className={drawn ? "scribble" : undefined}
        pathLength="1"
        stroke="var(--mark)"
        strokeWidth="6.4"
        strokeLinecap="butt"
        strokeLinejoin="bevel"
        d={SCRIBBLE}
      />
    )}
    {graced && (
      <path
        pathLength="1"
        stroke="var(--mark)"
        strokeOpacity="0.75"
        strokeWidth="3.6"
        strokeDasharray="0.012 0.018"
        d={SCRIBBLE}
      />
    )}
    {today && (
      <path stroke="currentColor" strokeWidth="1.8" d={loopPath(18, 18, 17, seed + 3)} />
    )}
  </svg>
);
