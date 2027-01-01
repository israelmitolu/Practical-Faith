import { Flame as Outline } from "lucide-react";
import { cn } from "@/lib/utils";

const OUTER =
  "M24.5 2.5C27 10.5 37.5 16 38.5 29 39 39 32.5 46 24 46 15.2 46 9 39.5 9.5 30.4 9.9 23.4 14.2 19.6 17 14 19.4 17.6 20 20.6 20.2 24 23.6 20 25.8 12 24.5 2.5Z";
const INNER =
  "M24.8 21C27.8 26 32 29.4 31.8 35.6 31.6 40.6 28.4 43.6 24 43.6 19.6 43.6 16.4 40.4 16.6 36 16.8 32.4 19.6 30.4 21 27.6 22.2 29.4 22.6 30.4 22.8 32 24.6 29.6 25.8 25.4 24.8 21Z";

/**
 * The streak: a fire that burns once today is confessed, and only an outline until then.
 * `catching` makes it flare up as it appears, and `sparks` are for when it's the main thing.
 */
export const Flame = ({
  lit,
  catching = false,
  sparks = false,
  className,
}: {
  lit: boolean;
  catching?: boolean;
  sparks?: boolean;
  className?: string;
}) =>
  lit ? (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("overflow-visible", catching && "flame-catch", className)}
    >
      {sparks &&
        [13, 20, 27, 33, 37].map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy="22"
            r={i % 2 ? 1.1 : 1.6}
            fill={i % 2 ? "#ffcf5c" : "#ff8a2b"}
            className="flame-spark"
            style={{ animationDelay: `${i * -470}ms`, animationDuration: `${1700 + i * 190}ms` }}
          />
        ))}
      <path d={OUTER} fill="#f26a1b" className="flame-lick" />
      <path d={INNER} fill="#ff9f2e" className="flame-lick [--lick:1.28] [animation-delay:-700ms] [animation-duration:1500ms]" />
      <path d={INNER} fill="#ffdf7e" className="flame-lick [--lick:0.78] [animation-delay:-300ms] [animation-duration:1100ms]" />
    </svg>
  ) : (
    <Outline className={cn("opacity-70", className)} strokeWidth={2} aria-hidden="true" />
  );
