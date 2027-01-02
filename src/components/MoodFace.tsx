import { useId, type ReactNode } from "react";
import { DoodleFace } from "@/components/DoodleFace";
import { useDisplay } from "@/lib/display";
import type { Mood } from "@/lib/types";
import { cn } from "@/lib/utils";

const dots = (
  <>
    <ellipse cx="23.5" cy="29" rx="2.6" ry="3.2" fill="currentColor" stroke="none" />
    <ellipse cx="40.5" cy="29" rx="2.6" ry="3.2" fill="currentColor" stroke="none" />
  </>
);
const TEAR = "#3d9be9";
const HEART = "M0 6C-4.6 2.9-6.4 0-5.2-2.7-4.1-5.1-1.2-4.6 0-1.9 1.2-4.6 4.1-5.1 5.2-2.7 6.4 0 4.6 2.9 0 6Z";

interface Face {
  /** Its colour, and the same in the shade. */
  hue: [string, string];
  eyes: ReactNode;
  mouth: ReactNode;
  /** Whatever sits outside the face: a tear, a heart, a spark. */
  extra?: ReactNode;
}

const FACES: Record<Mood, Face> = {
  joyful: {
    hue: ["#ffd257", "#f6b32c"],
    eyes: <path d="M18.8 29.6C20.4 24.8 25.6 24.8 27.2 29.4M36.8 29.4C38.4 24.8 43.6 24.8 45.2 29.6" />,
    mouth: (
      <>
        <path fill="currentColor" stroke="none" d="M19.5 36.5H44.5C44.5 44.6 39 50 32 50S19.5 44.6 19.5 36.5Z" />
        <path fill="#f4655a" stroke="none" d="M25 47.4C26.6 44.6 29 43.4 32 43.4S37.4 44.6 39 47.4C37 49 34.6 50 32 50S27 49 25 47.4Z" />
      </>
    ),
  },
  peaceful: {
    hue: ["#97d9b6", "#6cc096"],
    eyes: <path d="M18.6 28.4C20.6 32 25.4 32 27.4 28.4M36.6 28.4C38.6 32 43.4 32 45.4 28.4" />,
    mouth: <path d="M25 40.2C28.6 44 35.4 44 39 40.2" />,
  },
  anxious: {
    hue: ["#ffb37c", "#f5935a"],
    eyes: (
      <>
        {dots}
        <path d="M17.8 23C20.8 22.4 23.4 20.8 25 18.6M46.2 23C43.2 22.4 40.6 20.8 39 18.6" />
      </>
    ),
    mouth: <path d="M20.6 42.4C22.4 38.6 25.2 38.6 27 42S31.4 45.2 33.2 41.8 37.2 38.6 39 42 42 44 43.6 41.4" />,
    extra: <path fill={TEAR} d="M54.4 11.4C57.6 16 59.2 18.6 57.4 21 55.6 23.2 52.2 22.6 51.6 19.8 51.2 17.4 53 14.8 54.4 11.4Z" />,
  },
  fearful: {
    hue: ["#c3a8f0", "#a384de"],
    eyes: (
      <>
        <circle cx="23" cy="28" r="6.4" fill="#fff" stroke="none" />
        <circle cx="41" cy="28" r="6.4" fill="#fff" stroke="none" />
        <circle cx="23.6" cy="28.6" r="2.2" fill="currentColor" stroke="none" />
        <circle cx="40.4" cy="28.6" r="2.2" fill="currentColor" stroke="none" />
      </>
    ),
    mouth: <ellipse cx="32" cy="43.8" rx="4.4" ry="4.9" fill="currentColor" stroke="none" />,
  },
  sad: {
    hue: ["#93c8f5", "#6aaae6"],
    eyes: (
      <>
        {dots}
        <path d="M17.6 24.2C20.2 23.8 22.8 22.4 24.6 20.2M46.4 24.2C43.8 23.8 41.2 22.4 39.4 20.2" />
      </>
    ),
    mouth: <path d="M24.4 45.6C27.6 40.6 36.4 40.6 39.6 45.6" />,
    extra: <path fill="#2f86d6" d="M45 34.4C47.6 38.2 48.8 40.2 47.2 42.2 45.6 44 42.8 43.4 42.4 41 42 39 43.8 37.2 45 34.4Z" />,
  },
  hopeful: {
    hue: ["#ffc3b0", "#f79d86"],
    eyes: (
      <>
        <ellipse cx="25" cy="26.4" rx="2.6" ry="3.2" fill="currentColor" stroke="none" />
        <ellipse cx="42" cy="26.4" rx="2.6" ry="3.2" fill="currentColor" stroke="none" />
        <path d="M20.4 19.4C22.4 17.4 26 17.2 28.2 18.8M38.8 18.8C41 17.2 44.6 17.4 46.6 19.4" />
      </>
    ),
    mouth: <path d="M23.4 38.4C27.6 44.4 38.4 44.4 42.6 38.4" />,
    extra: <path fill="#ffc93d" d="M55.6 3.4C56.5 8 57.9 9.4 62.5 10.3 57.9 11.2 56.5 12.6 55.6 17.2 54.7 12.6 53.3 11.2 48.7 10.3 53.3 9.4 54.7 8 55.6 3.4Z" />,
  },
  grateful: {
    hue: ["#fba6c6", "#ee7eab"],
    eyes: <path d="M18.8 29.4C20.4 25 25.6 25 27.2 29.4M36.8 29.4C38.4 25 43.6 25 45.2 29.4" />,
    mouth: <path d="M23.8 38.4C27.8 44 36.2 44 40.2 38.4" />,
    extra: <path fill="#e23a63" transform="translate(54 13) rotate(12) scale(1.15)" d={HEART} />,
  },
  discouraged: {
    hue: ["#b9c6d2", "#98a9b9"],
    eyes: (
      <>
        <path d="M18 29.4C20.4 27.2 24 25.8 27.6 25.6M46 29.4C43.6 27.2 40 25.8 36.4 25.6" />
        <path d="M23.4 30.8V32M40.6 30.8V32" strokeWidth="4.4" />
      </>
    ),
    mouth: <path d="M26 45C29 42.2 35 42.2 38 45" />,
  },
  overwhelmed: {
    hue: ["#f9a096", "#ea7a70"],
    eyes: (
      <>
        <path className="face-spin" strokeWidth="2" d="M22.8 28.6C24.4 28 25 30.2 23.2 30.8 20.6 31.4 18.6 28.8 19.8 26 21.4 22.8 26.4 23 27.8 26.8 29 31 26 35 21.4 34.6" />
        <path className="face-spin" strokeWidth="2" d="M41 28.4C42.6 27.8 43.2 30 41.4 30.6 38.8 31.2 36.8 28.6 38 25.8 39.6 22.6 44.6 22.8 46 26.6 47.2 30.8 44.2 34.8 39.6 34.4" />
      </>
    ),
    mouth: <path d="M21.6 45 25.8 41.6 30 45.2 34.2 41.6 38.4 45.2 42.4 41.8" />,
  },
};

/**
 * A feeling, as a face. Inside a `group` it acts itself out when pressed or pointed at, and
 * with `acting`, once as it appears.
 */
export const MoodFace = (props: { mood: Mood; acting?: boolean; className?: string }) =>
  useDisplay().doodles ? <DoodleFace {...props} /> : <FlatFace {...props} />;

const FlatFace = ({ mood, acting, className }: { mood: Mood; acting?: boolean; className?: string }) => {
  const { hue, eyes, mouth, extra } = FACES[mood];
  const round = `face-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-mood={mood}
      className={cn("face overflow-visible text-[#22302a]", acting && "face-acting", className)}
    >
      <clipPath id={round}>
        <circle cx="32" cy="34" r="26" />
      </clipPath>
      <g className="face-head">
        {/* Lit from the top left, like the flowers in the garden. */}
        <circle cx="32" cy="34" r="26" fill={hue[1]} stroke="none" />
        <circle cx="29.5" cy="30.5" r="26.5" fill={hue[0]} stroke="none" clipPath={`url(#${round})`} />
        <g transform="translate(0 1)">
          {eyes}
          {mouth}
        </g>
      </g>
      {extra && (
        <g className="face-extra" stroke="none">
          {extra}
        </g>
      )}
    </svg>
  );
};
