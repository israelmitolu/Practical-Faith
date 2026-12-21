import { buzz } from "./buzz";
import { prefersReducedMotion } from "./motion";

const COLOURS = ["#ffdd57", "#a9dbf7", "#a8e3a1", "#ffafa0", "#ddbdf5", "#ffc278"];

/** Little things people draw in margins, on a 24 by 24 grid. */
const DOODLES = [
  // Star, in one line
  { d: "M4.5 20.5 11.8 2.6 18.9 20.8 2.2 9.4 21.6 8.8Z", filled: true },
  // Heart
  {
    d: "M12.2 20.6C6 16.4 2.4 12 3.4 7.6 4.6 3.2 10 3.4 11.9 8.2 14 3 20 3.4 20.8 7.8 21.4 12.2 17.4 16.6 12.2 20.6Z",
    filled: true,
  },
  // Squiggle
  { d: "M2 14C4 7 7 7 8.4 12S12.6 18 14.4 12 19 6 22 11", filled: false },
  // Spark
  { d: "M12 2.4V8M12.2 16V21.8M2.6 12.2H8M16 11.8H21.6", filled: false },
  // Loop
  { d: "M3 17C9 17 16 13 14.6 8 13.4 4 8 6 9.4 11 10.8 16 17 17 21.4 14", filled: false },
];

const HEART = DOODLES[1];
const HEART_COLOURS = ["#ff80a0", "#ffb3d4", "#ce2654", "#ffafa0"];

const between = (a: number, b: number) => a + Math.random() * (b - a);

interface Throw {
  count: number;
  pick: (i: number) => { d: string; filled: boolean; colour: string };
  size: [number, number];
  /** How far sideways and how high, in pixels a second. */
  across: number;
  up: [number, number];
  seconds: [number, number];
}

/** Throws drawings up from a point in the window, and lets them fall. */
const toss = ({ x, y }: { x: number; y: number }, how: Throw) => {
  if (prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:60";

  const flights = Array.from({ length: how.count }, (_, i) => {
    const { d, filled, colour } = how.pick(i);
    const size = between(...how.size);
    const piece = document.createElement("div");
    piece.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
    piece.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" overflow="visible" fill="${filled ? colour : "none"}" stroke="${filled ? "#16241f" : colour}" stroke-width="${filled ? 1.6 : 4}" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;
    layer.append(piece);

    // Up and outwards, then gravity.
    const vx = between(-1, 1) * how.across;
    const vy = -between(...how.up);
    const spin = between(-260, 260);
    const seconds = between(...how.seconds);
    const path = Array.from({ length: 14 }, (_, step) => {
      const t = (step / 13) * seconds;
      const scale = Math.min(1, 0.3 + t * 6);
      return {
        transform: `translate(${vx * t * (1 - t * 0.18)}px, ${vy * t + 560 * t * t}px) rotate(${spin * t}deg) scale(${scale})`,
        opacity: step > 10 ? (13 - step) / 3 : 1,
      };
    });
    return piece.animate(path, { duration: seconds * 1000, fill: "forwards" }).finished;
  });

  document.body.append(layer);
  void Promise.allSettled(flights).then(() => layer.remove());
};

/** A handful of margin drawings, for confessing. */
export const celebrate = (at: { x: number; y: number }) => {
  buzz([14, 60, 22]);
  toss(at, {
    count: 26,
    pick: (i) => ({ ...DOODLES[i % DOODLES.length], colour: COLOURS[i % COLOURS.length] }),
    size: [16, 34],
    across: Math.min(460, innerWidth * 0.75),
    up: [360, 780],
    seconds: [1.3, 1.9],
  });
};

/** A few small hearts out of a heart button. */
export const heartBurst = (at: { x: number; y: number }) => {
  buzz(10);
  toss(at, {
    count: 7,
    pick: (i) => ({ ...HEART, colour: HEART_COLOURS[i % HEART_COLOURS.length] }),
    size: [10, 17],
    across: 130,
    up: [240, 420],
    seconds: [0.75, 1.05],
  });
};
