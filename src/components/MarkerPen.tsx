import { forwardRef } from "react";

/** A highlighter, drawn. Its tip is the top left corner, so it can be put on a point. */
export const MarkerPen = forwardRef<SVGSVGElement, { className?: string }>(
  ({ className }, ref) => (
    <svg
      ref={ref}
      viewBox="0 0 84 84"
      className={className}
      fill="none"
      stroke="rgb(var(--foreground))"
      strokeWidth="2.2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path fill="var(--mark)" d="M1.6 6.8 8.2 1.4 17.6 13.8 12.4 18.4Z" />
      <path fill="rgb(var(--surface))" d="M10.8 18.9 18.3 12.2 31 20.6 19.6 32.2Z" />
      <path
        fill="var(--mark)"
        d="M19.2 32.6 31.4 20.2C46 33.4 60.8 48.6 73.4 62.8 74.8 68 67.4 75.2 62.4 74.2 47.4 61.4 32.6 47.2 19.2 32.6Z"
      />
      <path d="M55.6 67.6C59.8 65.8 64.6 61 66.6 56.4" />
      <path d="M33.8 31.2C40 36.6 45.8 42.4 51.4 48.4" opacity=".45" />
    </svg>
  )
);
MarkerPen.displayName = "MarkerPen";
