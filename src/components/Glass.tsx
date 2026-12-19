import { useEffect, useId, useRef, useState } from "react";
import { canBend, lensImage } from "@/lib/glass";
import { cn } from "@/lib/utils";

/** How thick the rounded edge is, in pixels. */
const BEZEL = 22;
/** The glass reaches this far past its edge, unseen. Blur gives out at the very end. */
const MARGIN = 40;

/**
 * A bar of glass behind whatever its parent holds. The parent needs `relative` and
 * `isolate`. For something that opens and closes, the `glass` class alone is enough.
 */
export const Glass = ({
  shown = true,
  className,
}: {
  shown?: boolean;
  className?: string;
}) => {
  const bar = useRef<HTMLDivElement>(null);
  const id = `glass-${useId().replace(/:/g, "")}`;
  const [lens, setLens] = useState<{ width: number; height: number; image: string }>();

  useEffect(() => {
    const element = bar.current;
    if (!element || !canBend()) return;
    const observer = new ResizeObserver(() => {
      const [width, height] = [element.offsetWidth, element.offsetHeight];
      if (!width || !height) return;
      const image = lensImage({ width, height, radius: height / 2, bezel: BEZEL }, MARGIN);
      setLens({ width: width + MARGIN * 2, height: height + MARGIN * 2, image });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const size = lens && { width: lens.width, height: lens.height };
  // Faded one by one: fading what's around the glass would hide the page from it.
  const fade = cn("transition-opacity duration-200", !shown && "opacity-0");

  return (
    <div
      ref={bar}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 -z-10", className)}
    >
      {lens && (
        <svg className="absolute h-0 w-0">
          <filter
            id={id}
            x="0"
            y="0"
            {...size}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={lens.image} {...size} result="lens" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lens"
              scale="64"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <div
          className={cn("glass absolute shadow-none", fade)}
          style={{
            inset: -MARGIN,
            ...(lens && { backdropFilter: `url(#${id}) blur(4px) saturate(1.8)` }),
          }}
        />
      </div>
      <div className={cn("glass-rim absolute inset-0 rounded-full", fade)} />
    </div>
  );
};
