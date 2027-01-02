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
const SOFT = { blur: 2, saturate: 1.6 };

interface Lens {
  width: number;
  height: number;
  image: string;
}

const only = (row: number) =>
  [0, 1, 2].map((at) => [0, 1, 2, 3, 4].map((i) => (at === row && i === row ? 1 : 0)).join(" ")).join(" ") +
  " 0 0 0 1 0";

/** Between the lens and the page in Safari's glass, so that blurring one leaves the other alone. */
const GAP = 12;

/**
 * What a bar of glass shows in Safari: a copy of the page, which it can bend.
 *
 * Safari measures a filter by everything inside the element, seen or not, and here that's a
 * whole page. So a picture of the lens given to the filter would be stretched over all of it,
 * and a long page would be too much to filter at all. Instead the lens is in here too, out of
 * sight just above the bar, and the filter brings it down over the page. Nothing in here may
 * have a graphics layer of its own either (see [data-copy] in index.css), since Safari leaves
 * those out of a filter.
 */
const Copy = ({
  filter,
  lens: { width, height, image },
  onChange,
}: {
  filter: string;
  lens: Lens;
  onChange: (on: boolean) => void;
}) => {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = document.getElementById("page");
    if (!holder.current || !page) return;
    holder.current.inert = true;
    return mirror(holder.current, page, onChange);
  }, [onChange]);
  // Bending every pixel of a phone's screen is slow, and the blur hides most of them. So it's
  // all done small and drawn large.
  const [small] = useState(() => Math.min(3, Math.max(1, Math.round(devicePixelRatio))));
  const [w, h, down] = [width / small, height / small, (height + GAP) / small];
  return (
    <>
      <svg className="absolute h-0 w-0">
        <filter id={filter} colorInterpolationFilters="sRGB">
          <feOffset in="SourceGraphic" dy={down} result="lens" />
          <feGaussianBlur in="SourceGraphic" stdDeviation={SOFT.blur / small} />
          <feColorMatrix type="saturate" values={String(SOFT.saturate)} result="page" />
          <feDisplacementMap
            in="page"
            in2="lens"
            scale={BEND.green / small}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <div
        data-lens=""
        className="absolute left-0 origin-top-left"
        style={{
          top: -(height + GAP),
          width: w,
          height: h + down,
          transform: `scale(${small})`,
          filter: `url(#${filter})`,
          clipPath: `inset(${down}px 0 0 round ${h / 2}px)`,
        }}
      >
        <img src={image} alt="" className="absolute left-0 top-0 max-w-none" style={{ width: w, height: h }} />
        <div className="absolute left-0 overflow-hidden" style={{ top: down, width: w, height: h }}>
          <div
            ref={holder}
            data-copy=""
            className="origin-top-left overflow-hidden bg-background text-foreground"
            style={{ width, height, transform: `scale(${1 / small})` }}
          />
        </div>
      </div>
    </>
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
  const [lens, setLens] = useState<Lens>();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const element = bar.current;
    if (!element || !how) return;
    const margin = how === "behind" ? MARGIN : 0;
    let latest = 0;
    const observer = new ResizeObserver(() => {
      const [width, height] = [element.offsetWidth, element.offsetHeight];
      const mine = ++latest;
      if (!width || !height) return setLens(undefined);
      const image = lensImage({ width, height, radius: height / 2, bezel: BEZEL }, margin);
      // A filter that's made before the picture in it is ready may never show it.
      const picture = new Image();
      picture.src = image;
      void picture.decode().then(
        () => mine === latest && setLens({ width: width + margin * 2, height: height + margin * 2, image }),
        () => {}
      );
    });
    observer.observe(element);
    return () => {
      latest = -1;
      observer.disconnect();
    };
  }, [how]);

  const size = lens && { width: lens.width, height: lens.height };
  const bends = how === "behind" || copied;

  return (
    <div
      ref={bar}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 -z-10", className)}
    >
      {lens && how === "behind" && (
        <svg className="absolute h-0 w-0">
          <filter id={id} x={0} y={0} {...size} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={lens.image} {...size} preserveAspectRatio="none" result="lens" />
            {(["red", "green", "blue"] as const).map((colour, i) => (
              <Bent key={colour} scale={BEND[colour]} only={only(i)} result={colour} />
            ))}
            <feBlend in="red" in2="green" mode="screen" result="both" />
            <feBlend in="both" in2="blue" mode="screen" />
          </filter>
        </svg>
      )}
      {lens && how === "copy" && <Copy filter={id} lens={lens} onChange={setCopied} />}
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <div
          className={cn("glass absolute shadow-none", bends && "glass-clear")}
          style={{
            inset: -MARGIN,
            ...(lens &&
              how === "behind" && {
              backdropFilter: `url(#${id}) blur(${SOFT.blur}px) saturate(${SOFT.saturate})`,
            }),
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
