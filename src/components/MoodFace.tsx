import type { CSSProperties, ReactNode } from "react";
import { loopPath, seedFrom } from "@/lib/marker";
import type { Category, Mood } from "@/lib/types";
import { cn } from "@/lib/utils";

const dots = (
  <>
    <ellipse cx="23.5" cy="29" rx="2.3" ry="2.9" fill="currentColor" stroke="none" />
    <ellipse cx="40" cy="28.6" rx="2.3" ry="2.9" fill="currentColor" stroke="none" />
  </>
);

interface Face {
  ink: Category;
  eyes: ReactNode;
  mouth: ReactNode;
  /** Whatever sits outside the face: a tear, a heart, a spark. */
  extra?: ReactNode;
}

const FACES: Record<Mood, Face> = {
  joyful: {
    ink: "faith",
    eyes: <path d="M18.6 29.4C20 24.6 25.4 24.4 27.2 28.8M36.2 28.8C37.8 24.2 43.2 24.4 45 29" />,
    mouth: (
      <path
        fill="currentColor"
        d="M19.6 36.4C27 38.4 37 38.2 44.4 35.8 43.6 44.6 38.2 49.6 32 49.4 25.4 49.2 20.6 44.4 19.6 36.4Z"
      />
    ),
  },
  peaceful: {
    ink: "healing",
    eyes: <path d="M18.4 28C20.4 31.8 25.4 31.8 27.4 28.2M36.4 28C38.4 31.6 43.4 31.4 45.2 27.6" />,
    mouth: <path d="M25 40.4C28.6 44.4 35.4 44.4 39 40" />,
  },
  anxious: {
    ink: "strength",
    eyes: (
      <>
        {dots}
        <path d="M17.6 23.4C20.4 22.8 23.4 21 25 18.8M46 22.8C43 22.4 40 20.6 38.6 18.4" />
      </>
    ),
    mouth: <path d="M20.6 42.6C22.4 38.6 25 38.6 26.8 42S31 45.2 32.8 41.6 37 38.4 38.8 41.8 42 44 43.6 41" />,
    extra: <path fill="rgb(var(--surface))" d="M54.6 12.4C57.6 17 59.2 19.6 57.4 21.8 55.6 23.8 52.2 23 51.8 20.2 51.6 18 53.2 15.6 54.6 12.4Z" />,
  },
  fearful: {
    ink: "wisdom",
    eyes: (
      <>
        <path fill="rgb(var(--surface))" d="M23 22.2C27.4 22 29.4 25.4 29.2 28.6 29 32.4 26.2 34.8 22.8 34.4 19 34 17.2 31 17.6 27.6 18 24.4 20 22.4 23 22.2Z" />
        <path fill="rgb(var(--surface))" d="M41.2 22C45.4 22.2 47 25.4 46.8 28.8 46.6 32.2 43.8 34.6 40.6 34.2 37 33.8 35.2 30.8 35.6 27.4 36 24.2 38.2 22 41.2 22Z" />
        <circle cx="23.8" cy="28.8" r="1.7" fill="currentColor" stroke="none" />
        <circle cx="41" cy="28.6" r="1.7" fill="currentColor" stroke="none" />
      </>
    ),
    mouth: <path fill="currentColor" d="M31.8 40.2C35 40 36.6 42.2 36.4 44.6 36.2 47.2 34 48.6 31.6 48.4 29 48.2 27.6 46.2 27.8 44 28 41.8 29.6 40.4 31.8 40.2Z" />,
  },
  sad: {
    ink: "peace",
    eyes: (
      <>
        {dots}
        <path d="M17.4 24.6C20 24.2 22.8 22.8 24.6 20.8M46 24C43.4 23.8 40.8 22.4 39.2 20.2" />
      </>
    ),
    mouth: <path d="M24 46C27.4 40.6 36.2 40.4 39.8 45.4" />,
    extra: <path fill="rgb(var(--surface))" d="M44.8 34.6C47 38 48.2 40 46.8 41.8 45.4 43.4 42.8 42.8 42.4 40.6 42.2 38.8 43.6 37 44.8 34.6Z" />,
  },
  hopeful: {
    ink: "daily",
    eyes: (
      <>
        <ellipse cx="25.6" cy="25.4" rx="2.4" ry="3" fill="currentColor" stroke="none" />
        <ellipse cx="42" cy="24.8" rx="2.4" ry="3" fill="currentColor" stroke="none" />
        <path d="M20.6 19C22.6 17 26 16.6 28.2 18M38.4 17.6C40.4 15.8 43.8 15.8 45.8 17.6" />
      </>
    ),
    mouth: <path d="M23 38.6C27.4 44.8 37.8 44.6 42.4 37.4" />,
    extra: <path d="M54.8 4.2V10.4M50.8 7.4H58.8M60.2 13.6V16.4" />,
  },
  grateful: {
    ink: "identity",
    eyes: <path d="M18.6 29C20.2 24.8 25.4 24.8 27 28.6M36.4 28.6C38 24.6 43.2 24.6 44.8 28.8" />,
    mouth: <path d="M23.6 38.2C27.6 44 36.6 44 40.4 37.8M15.8 34.6 18 33.4M46.4 33.2 48.6 34.2" />,
    extra: (
      <path
        fill="var(--mark-strength)"
        d="M54.6 20.8C49.6 17.4 47.6 14 49 11.2 50.4 8.8 53.6 9.6 54.4 12.4 55.8 9.4 59.4 9.2 60.2 11.8 61 14.8 58.6 17.8 54.6 20.8Z"
      />
    ),
  },
  discouraged: {
    ink: "protection",
    eyes: (
      <>
        <path d="M17.8 29.8C20.2 27.4 24 25.8 27.8 25.6M36.2 25.4C40 25.6 43.8 27 46 29.4" />
        <path d="M23.2 30.4V32.2M40.8 30.2V32" strokeWidth="4" />
      </>
    ),
    mouth: <path d="M26 45.4C29 42.2 35 42.2 38 45" />,
  },
  overwhelmed: {
    ink: "prosperity",
    eyes: (
      <>
        <path className="face-spin" strokeWidth="1.9" d="M22.8 28.6C24.4 28 25 30.2 23.2 30.8 20.6 31.4 18.6 28.8 19.8 26 21.4 22.8 26.4 23 27.8 26.8 29 31 26 35 21.4 34.6" />
        <path className="face-spin" strokeWidth="1.9" d="M41 28.4C42.6 27.8 43.2 30 41.4 30.6 38.8 31.2 36.8 28.6 38 25.8 39.6 22.6 44.6 22.8 46 26.6 47.2 30.8 44.2 34.8 39.6 34.4" />
      </>
    ),
    mouth: <path d="M21.6 45 25.8 41.6 30 45.2 34.2 41.4 38.2 45 42.2 41.8" />,
  },
};

/** A mood, drawn. Inside a `group` it acts itself out on hover and focus. */
export const MoodFace = ({
  mood,
  acting,
  className,
}: {
  mood: Mood;
  /** Act it out once, without being touched. */
  acting?: boolean;
  className?: string;
}) => {
  const { ink, eyes, mouth, extra } = FACES[mood];
  const seed = seedFrom(mood);

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-mood={mood}
      className={cn("face overflow-visible", acting && "face-acting", className)}
      style={{ "--mark": `var(--mark-${ink})` } as CSSProperties}
    >
      <g className="face-head">
        {/* The colour never quite lines up with the ink. */}
        <path
          d={loopPath(34.4, 34.6, 24.6, seed + 5, 0.05)}
          fill="var(--mark)"
          stroke="none"
        />
        <path d={loopPath(32, 32, 25, seed)} />
        <g className="face-eyes">{eyes}</g>
        {mouth}
      </g>
      {extra && <g className="face-extra">{extra}</g>}
    </svg>
  );
};
