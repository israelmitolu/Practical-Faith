import { buzz } from "./buzz";
import { prefersReducedMotion } from "./motion";

/*
 * Confetti, out of the same garden that confessing plants: petals, leaves and a few hearts.
 * Each piece goes up, then flutters down, turning over as it falls.
 */

const PETALS = ["#ffc93d", "#6fb4ea", "#ff9d4d", "#bd8ae8", "#f4655a", "#f887b4", "#ffb7a5"];
const LEAVES = ["#3f9b6f", "#7cc49d"];

/** On a 24 by 24 grid. */
const PETAL = "M12 22C3 17 2 7 8.5 3 10.5 1.8 11.5 2.8 12 3.8 12.5 2.8 13.5 1.8 15.5 3 22 7 21 17 12 22Z";
const LEAF = "M3 21C2 10 9 3 21 3 21 15 14 22 3 21Z";
const PAPER = "M8 2h8v20H8z";
const DOT = "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z";
const HEART = "M12 21C5.5 16.5 2 12.7 2 8.4 2 5.2 4.4 3 7.2 3 9.2 3 11 4.1 12 5.9 13 4.1 14.8 3 16.8 3 19.6 3 22 5.2 22 8.4 22 12.7 18.5 16.5 12 21Z";
const HEARTS = ["#ff6f93", "#ffa3bd", "#ce2654"];

const between = (a: number, b: number) => a + Math.random() * (b - a);

interface Point {
  x: number;
  y: number;
}

interface Throw {
  count: number;
  pick: (i: number) => { d: string; colour: string };
  size: [number, number];
  /** How far sideways and how high, in pixels a second. */
  across: number;
  up: [number, number];
  seconds: [number, number];
  /** How hard it's pulled down, and how far it sways on the way. */
  gravity: number;
  sway: number;
}

const STEPS = 18;

/** Throws pieces up from a point in the window, and lets them fall. */
const toss = ({ x, y }: Point, how: Throw) => {
  if (prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:60";

  const flights = Array.from({ length: how.count }, (_, i) => {
    const { d, colour } = how.pick(i);
    const size = between(...how.size);
    const piece = document.createElement("div");
    piece.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;will-change:transform`;
    piece.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="${colour}"><path d="${d}"/></svg>`;
    layer.append(piece);

    const vx = between(-1, 1) * how.across;
    const vy = -between(...how.up);
    const [spin, flip, beat] = [between(-220, 220), between(-420, 420), between(2, 4)];
    const seconds = between(...how.seconds);
    const path = Array.from({ length: STEPS }, (_, step) => {
      const part = step / (STEPS - 1);
      const t = part * seconds;
      // The air slows it sideways, and it sways more the longer it falls.
      const across = (vx * (1 - Math.exp(-1.6 * t))) / 1.6 + Math.sin(t * beat * 1.6) * how.sway * part;
      const drop = vy * t + how.gravity * t * t;
      return {
        transform: `translate(${across}px, ${drop}px) scale(${Math.min(1, 0.3 + t * 6)}) rotate(${spin * t}deg) rotateX(${how.sway ? flip * t : 0}deg)`,
        opacity: part > 0.8 ? (1 - part) / 0.2 : 1,
      };
    });
    return piece.animate(path, { duration: seconds * 1000, fill: "forwards" }).finished;
  });

  document.body.append(layer);
  void Promise.allSettled(flights).then(() => layer.remove());
};

/** The middle of something on the page. */
export const middleOf = (element: Element): Point => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

/** Petals for confessing, and twice as many for a day worth more than most. */
export const celebrate = (at: Point, much = false) => {
  buzz([14, 60, 22]);
  toss(at, {
    count: much ? 64 : 36,
    pick: (i) =>
      i % 9 === 4
        ? { d: HEART, colour: HEARTS[0] }
        : i % 4 === 3
          ? { d: LEAF, colour: LEAVES[i % 2] }
          : { d: PETAL, colour: PETALS[i % PETALS.length] },
    size: [11, 24],
    across: Math.min(620, innerWidth * 1.15),
    up: [420, 980],
    seconds: [1.9, 3],
    gravity: 330,
    sway: 26,
  });
};

/** Paper from a party popper, for the new year. */
export const party = (at: Point) =>
  toss(at, {
    count: 46,
    pick: (i) => ({
      d: i % 5 === 2 ? DOT : i % 5 === 4 ? PETAL : PAPER,
      colour: [...PETALS, LEAVES[1]][i % (PETALS.length + 1)],
    }),
    size: [8, 17],
    across: Math.min(560, innerWidth * 1.1),
    up: [120, 420],
    seconds: [1.8, 2.9],
    gravity: 210,
    sway: 30,
  });

/** A few small hearts out of a heart button. */
export const heartBurst = (at: Point) => {
  buzz(10);
  toss(at, {
    count: 8,
    pick: (i) => ({ d: HEART, colour: HEARTS[i % HEARTS.length] }),
    size: [9, 16],
    across: 190,
    up: [220, 400],
    seconds: [0.75, 1.1],
    gravity: 480,
    sway: 0,
  });
};
