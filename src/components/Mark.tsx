import type { CSSProperties, ReactNode } from "react";
import type { Category } from "@/lib/types";

interface MarkProps {
  category: Category;
  /** Leave out for text that is always marked. Changing it animates the stroke. */
  marked?: boolean;
  children: ReactNode;
}

/** Text highlighted in its category's colour. */
export const Mark = ({ category, marked, children }: MarkProps) => (
  <span
    className="mark"
    data-marked={marked}
    style={{ "--mark": `var(--mark-${category})` } as CSSProperties}
  >
    {children}
  </span>
);
