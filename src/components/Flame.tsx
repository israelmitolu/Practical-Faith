import { cn } from "@/lib/utils";

const OUTER =
  "M24.5 3.5C27 11 37.5 16.5 38 29 38.4 38.6 32 45 24 45 15.6 45 9.6 38.8 10 30.4 10.4 23.4 14.6 19.8 17.2 14.6 19.4 18.2 20 21 20.2 24.4 23.6 20.2 25.8 12.6 24.5 3.5Z";
const INNER =
  "M24.8 23C27.6 27.4 31 30.2 30.8 35.4 30.6 39.4 27.8 41.8 24 41.8 20.2 41.8 17.4 39.2 17.6 35.6 17.8 32.4 20.2 30.8 21.4 28.4 22.4 30 22.8 31 23 32.6 24.6 30.4 25.6 27 24.8 23Z";

/**
 * The streak's flame, drawn in ink like the faces. Lit once today is confessed, and
 * grey until then. `alive` lets it flicker; `pop` makes it catch as it appears.
 */
export const Flame = ({
  lit,
  alive = false,
  pop = false,
  className,
}: {
  lit: boolean;
  alive?: boolean;
  pop?: boolean;
  className?: string;
}) => (
  <svg
    viewBox="0 0 48 48"
    aria-hidden="true"
    className={cn("overflow-visible", pop && "flame-pop", className)}
  >
    <g className={cn(lit && alive && "flame-flicker")}>
      <path
        d={OUTER}
        fill={lit ? "#ff9640" : "rgb(var(--accent))"}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {lit && (
        <path
          d={INNER}
          fill="#ffd257"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          className={cn(alive && "flame-flicker-inner")}
        />
      )}
    </g>
  </svg>
);
