import { useEffect, useId, useRef, useState } from "react";
import { howToBend, lensImage } from "@/lib/glass";
import { mirror } from "@/lib/mirror";
import { cn } from "@/lib/utils";

/** How thick the rounded edge is, in pixels. */
const BEZEL = 24;
/** The glass reaches this far past its edge, unseen. Blur gives out at the very end. */
const MARGIN = 40;
/** How far the edge bends light. Each colour goes its own way a little, as in real glass. */
const BEND = { red: 67, green: 65, blue: 63 };
/** Enough blur to read what's on the glass over words, and little enough to see them bend. */
const SOFT = "blur(2.5px) saturate(1.6)";

const only = (row: number) =>
  [0, 1, 2].map((at) => [0, 1, 2, 3, 4].map((i) => (at === row && i === row ? 1 : 0)).join(" ")).join(" ") +
  " 0 0 0 1 0";

/** What a bar of glass shows in Safari: a copy of the page, which it can bend. */
const Copy = ({ filter, onChange }: { filter: string; onChange: (on: boolean) => void }) => {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = document.getElementById("page");
    if (!holder.current || !page) return;
    holder.current.inert = true;
    return mirror(holder.current, page, onChange);
  }, [onChange]);
  return (
    // Safari stretches a filter over everything in the element, seen or not, unless what's in it
    // has a layer of its own.
    <div className="absolute" style={{ inset: -MARGIN, filter: `url(#${filter}) ${SOFT}` }}>
      <div ref={holder} data-copy="" className="absolute inset-0 overflow-hidden bg-background [will-change:transform]" />
    </div>
  );
};

/**
 * A bar of glass behind whatever its parent holds. The parent needs `relative` and
 * `isolate`. For something that opens and closes, the `glass` class alone is enough.
 */
export const Glass = ({ className }: { className?: string }) => {
  const bar = useRef<HTMLDivElement>(null);
  const id = `glass-${useId().replace(/:/g, "")}`;
  const [how] = useState(howToBend);
  const [lens, setLens] = useState<{ width: number; height: number; image: string }>();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const element = bar.current;
    if (!element || !how) return;
    const observer = new ResizeObserver(() => {
      const [width, height] = [element.offsetWidth, element.offsetHeight];
      if (!width || !height) return setLens(undefined);
      const image = lensImage({ width, height, radius: height / 2, bezel: BEZEL }, MARGIN);
      setLens({ width: width + MARGIN * 2, height: height + MARGIN * 2, image });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [how]);

  const size = lens && { width: lens.width, height: lens.height };
  const bends = how === "behind" || copied;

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
            // Safari would measure pixels from the corner of the page, and not of the glass.
            {...(how === "behind"
              ? { x: 0, y: 0, ...size, filterUnits: "userSpaceOnUse" }
              : { x: 0, y: 0, width: 1, height: 1, filterUnits: "objectBoundingBox" })}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={lens.image}
              {...(how === "behind" && size)}
              preserveAspectRatio="none"
              result="lens"
            />
            {how === "behind" ? (
              <>
                {(["red", "green", "blue"] as const).map((colour, i) => (
                  <Bent key={colour} scale={BEND[colour]} only={only(i)} result={colour} />
                ))}
                <feBlend in="red" in2="green" mode="screen" result="both" />
                <feBlend in="both" in2="blue" mode="screen" />
              </>
            ) : (
              <feDisplacementMap
                in="SourceGraphic"
                in2="lens"
                scale={BEND.green}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            )}
          </filter>
        </svg>
      )}
      <div className="absolute inset-0 overflow-hidden rounded-full">
        {lens && how === "copy" && <Copy filter={id} onChange={setCopied} />}
        <div
          className={cn("glass absolute shadow-none", bends && "glass-clear")}
          style={{
            inset: -MARGIN,
            ...(lens && how === "behind" && { backdropFilter: `url(#${id}) ${SOFT}` }),
          }}
        />
      </div>
      <div className="glass-rim glass-shine absolute inset-0 rounded-full" />
    </div>
  );
};

/** The page as one colour of light sees it through the edge. */
const Bent = ({ scale, only: matrix, result }: { scale: number; only: string; result: string }) => (
  <>
    <feDisplacementMap
      in="SourceGraphic"
      in2="lens"
      scale={scale}
      xChannelSelector="R"
      yChannelSelector="G"
      result={`${result}-bent`}
    />
    <feColorMatrix in={`${result}-bent`} type="matrix" values={matrix} result={result} />
  </>
);
