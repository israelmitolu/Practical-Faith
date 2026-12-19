import type { CSSProperties } from "react";
import { seedFrom, strokePath } from "@/lib/marker";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MarkProps {
  category: Category;
  /** Draw the stroke when it appears, for page titles. */
  drawn?: boolean;
  children: string;
}

/** A word or two on a highlighter stroke, in its category's colour. */
export const Mark = ({ category, drawn, children }: MarkProps) => {
  const width = 24 + children.length * 15;

  return (
    <span
      className={cn("mark", drawn && "mark-drawn")}
      style={{ "--mark": `var(--mark-${category})` } as CSSProperties}
    >
      <svg viewBox={`0 0 ${width} 34`} preserveAspectRatio="none" aria-hidden="true">
        <path
          fill="var(--mark)"
          d={strokePath({
            from: 3,
            to: width - 3,
            y: 17,
            height: 28,
            seed: seedFrom(children),
          })}
        />
      </svg>
      {children}
    </span>
  );
};
