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

const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Throws a handful of drawings up from a point in the window. */
export const celebrate = ({ x, y }: { x: number; y: number }) => {
  if (prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:60";

  const flights = Array.from({ length: 26 }, (_, i) => {
    const { d, filled } = DOODLES[i % DOODLES.length];
    const colour = COLOURS[i % COLOURS.length];
    const size = between(16, 34);
    const piece = document.createElement("div");
    piece.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
    piece.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" overflow="visible" fill="${filled ? colour : "none"}" stroke="${filled ? "#16241f" : colour}" stroke-width="${filled ? 1.6 : 4}" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`;
    layer.append(piece);

    // Up and outwards, then gravity.
    const vx = between(-1, 1) * Math.min(460, innerWidth * 0.75);
    const vy = between(-780, -360);
    const spin = between(-260, 260);
    const seconds = between(1.3, 1.9);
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
