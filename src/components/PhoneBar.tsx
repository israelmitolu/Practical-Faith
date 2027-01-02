import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PenLine } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Glass } from "@/components/Glass";
import { TabBar } from "@/components/MainNav";
import { buzz } from "@/lib/buzz";
import { APART, barPath, dropPath, neckPath, RADIUS, SNAP, TOUCH } from "@/lib/drop";
import { howToBend } from "@/lib/glass";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** How far down a page writing is offered, for the pages where someone might want to. */
const OFFERED: [page: RegExp, after: number][] = [
  // Once "I've confessed this" has gone by, so there's only ever one thing to press.
  [/^\/$/, 340],
  [/^\/(explore|profile)(\/|$)/, 120],
];
/** How far back up before it's taken in again, so that it doesn't dither. */
const SLACK = 70;

const useOffered = () => {
  const { pathname } = useLocation();
  const [offered, setOffered] = useState(false);
  useEffect(() => {
    const after = OFFERED.find(([page]) => page.test(pathname))?.[1];
    const update = () => {
      if (after === undefined) return setOffered(false);
      // A page that's too short to scroll that far has it from the start.
      const short = document.documentElement.scrollHeight - innerHeight < after;
      setOffered((now) => short || scrollY > (now ? after - SLACK : after));
    };
    // After the page has gone to its top, and has something on it.
    const timer = setTimeout(update, 350);
    addEventListener("scroll", update, { passive: true });
    return () => {
      clearTimeout(timer);
      removeEventListener("scroll", update);
    };
  }, [pathname]);
  return offered;
};

/** A spring, a little loose going out and quicker coming in. */
const SPRING = { out: { pull: 190, drag: 14.5 }, in: { pull: 260, drag: 24 } };

/**
 * The bar at the bottom of a phone. Writing isn't always wanted, so it's not always there: it
 * swells out of the end of the bar like a drop of water, hangs on by a thread, and comes away.
 * While that happens both are one shape (see drop.ts), and glass again once they're still.
 */
export const PhoneBar = ({ avatar, onWrite }: { avatar: string; onWrite: () => void }) => {
  const offered = useOffered();
  const box = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLDivElement>(null);
  const shapes = useRef<SVGPathElement[]>([]);
  const pen = useRef<HTMLButtonElement>(null);
  /** How far out the drop is, and how fast it's going. Kept, so it can turn round half way. */
  const at = useRef({ x: 0, speed: 0, joined: true });
  const [moving, setMoving] = useState(false);
  /** Whether it's out, or on its way. */
  const [out, setOut] = useState(false);
  // Safari can't always blur behind a shape that changes, so there it's less clear instead.
  const [clear] = useState(() => howToBend() === "behind");

  useLayoutEffect(() => {
    const state = at.current;
    const to = offered ? APART : 0;
    const show = () => {
      box.current!.style.setProperty("--out", `${state.x.toFixed(2)}px`);
      // The pen comes up through the water as it's let go.
      pen.current!.style.setProperty("--pen", Math.min(1, Math.max(0, (state.x - 22) / 42)).toFixed(3));
    };
    if (state.x === to && !state.speed) return;
    setOut(true);
    if (prefersReducedMotion() || !box.current!.offsetWidth) {
      Object.assign(state, { x: to, speed: 0, joined: !offered });
      show();
      setOut(offered);
      return;
    }
    setMoving(true);
    const { pull, drag } = SPRING[offered ? "out" : "in"];
    let last = performance.now();
    let apartFor = 0;
    let frame = requestAnimationFrame(function step(now) {
      const width = box.current!.offsetWidth;
      // In small steps, so that a slow phone gets the same spring.
      let left = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (; left > 0; left -= 0.004) {
        const dt = Math.min(0.004, left);
        state.speed += ((to - state.x) * pull - state.speed * drag) * dt;
        state.x += state.speed * dt;
        if (!state.joined) apartFor += dt;
      }
      if (state.joined && offered && state.x >= SNAP) {
        state.joined = false;
        buzz(8);
      } else if (!state.joined && !offered && state.x <= TOUCH) state.joined = true;
      show();
      const wobble = state.joined ? 0 : -0.13 * Math.exp(-apartFor * 7) * Math.cos(apartFor * 27);
      const middle = width - RADIUS;
      const paths = [
        barPath(width - state.x),
        dropPath(middle, offered ? wobble : 0),
        state.joined ? neckPath(middle - state.x, state.x, offered ? SNAP : TOUCH + 4) : "",
      ];
      water.current!.style.clipPath = `path("${paths.join("")}")`;
      shapes.current.forEach((shape, i) => shape.setAttribute("d", paths[i % 3]));
      const still = Math.abs(to - state.x) < 0.15 && Math.abs(state.speed) < 4 && (!offered || apartFor > 0.42);
      if (!still) {
        frame = requestAnimationFrame(step);
        return;
      }
      Object.assign(state, { x: to, speed: 0, joined: !offered });
      show();
      setMoving(false);
      setOut(offered);
    });
    return () => cancelAnimationFrame(frame);
  }, [offered]);

  const three = (from: number, props: object) =>
    [0, 1, 2].map((i) => (
      <path key={i} ref={(shape) => void (shape && (shapes.current[from + i] = shape))} {...props} />
    ));

  return (
    <div ref={box} data-moving={moving} className="phone-bar relative isolate h-[60px]">
      <div className="phone-glass absolute inset-y-0 left-0 isolate -z-10" style={{ right: offered ? APART : 0 }}>
        <Glass />
      </div>
      <div className="phone-water pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <svg className="absolute inset-0 h-full w-full overflow-visible">
          <mask id="outside" maskUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="200">
            <rect x="-60" y="-60" width="600" height="200" fill="#fff" />
            {three(0, { fill: "#000" })}
          </mask>
          <filter id="soft" filterUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="200">
            <feGaussianBlur stdDeviation="8" />
            <feOffset dy="6" />
          </filter>
          <g mask="url(#outside)">
            {/* Safari cuts a shadow off at the edges of the box. */}
            {clear && (
              <g className="phone-water-shade" filter="url(#soft)">
                {three(3, {})}
              </g>
            )}
            <g className="phone-water-rim">{three(6, { strokeWidth: 1.5 })}</g>
          </g>
        </svg>
        <div
          ref={water}
          className={cn("glass absolute inset-0 shadow-none", clear && "glass-clear")}
          style={clear ? { backdropFilter: "blur(2px) saturate(1.6)" } : undefined}
        />
      </div>
      <div style={{ marginRight: "var(--out, 0px)" }}>
        <TabBar avatar={avatar} />
      </div>
      <button
        ref={pen}
        type="button"
        onClick={onWrite}
        aria-label="Write a confession"
        // Out of reach until it's there to be seen.
        disabled={!offered}
        className={cn(
          "write absolute right-0 top-0 isolate flex h-[60px] w-[60px] items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.3,1.6,0.45,1)] active:scale-90",
          !out && "invisible"
        )}
      >
        {out && (
          <span className="phone-glass absolute inset-0 isolate -z-10">
            <Glass />
          </span>
        )}
        <span className="phone-pen">
          <PenLine className="h-6 w-6" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
};
