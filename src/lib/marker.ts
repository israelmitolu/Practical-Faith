/*
 * Draws what a hand would: strokes with uneven edges and circles that don't quite
 * close. Everything comes from a seed, so the same thing always looks the same.
 */

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Smooth wandering between -1 and 1. */
const wander = (t: number, seed: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const ease = f * f * (3 - 2 * f);
  return hash(i + seed * 57) * (1 - ease) + hash(i + 1 + seed * 57) * ease;
};

const round = (n: number) => Math.round(n * 10) / 10;

/** A whole number for a piece of text, to use as its seed. */
export const seedFrom = (text: string) =>
  [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);

interface Stroke {
  /** Where the ink starts and ends. */
  from: number;
  to: number;
  /** The middle of the line of text. */
  y: number;
  height: number;
  seed: number;
}

/**
 * The outline of a highlighter stroke. The edges depend only on the position along
 * the line, so a stroke can grow without the ink already laid moving about.
 */
export const strokePath = ({ from, to, y, height, seed }: Stroke) => {
  const width = to - from;
  if (width <= 0) return "";
  const step = height * 0.35;
  const half = height / 2;
  // The chisel tip is held at an angle, so both ends lean the same way.
  const lean = Math.min(height * 0.14, width / 3);
  const edge = (x: number, side: number) =>
    y +
    side * half +
    wander(x / (height * 2.6), seed + side) * height * 0.055 +
    wander(x / (height * 9), seed) * height * 0.05;

  const xs: number[] = [];
  for (let x = Math.ceil(from / step) * step; x < to; x += step) xs.push(x);

  const line = (x: number, side: number) => `${round(x)} ${round(edge(x, side))}`;
  const end = (x: number, down: 1 | -1) =>
    [0.15, 0.5, 0.85].map((t) => {
      const at = down === 1 ? t : 1 - t;
      const bite = hash(seed * 3 + at * 11 + down) * height * 0.035;
      return `${round(x + lean * (0.5 - at) + bite + down * height * 0.04)} ${round(
        y - half + at * height
      )}`;
    });

  const inside = xs.filter((x) => x > from + lean && x < to - lean);
  const points = [
    line(from + lean / 2, -1),
    ...inside.map((x) => line(x, -1)),
    line(to + lean / 2, -1),
    ...end(to, 1),
    line(to - lean / 2, 1),
    ...inside.reverse().map((x) => line(x, 1)),
    line(from - lean / 2, 1),
    ...end(from, -1),
  ];
  return `M${points.join("L")}Z`;
};

/** A loop drawn in one go: it wobbles, and runs past where it started. */
export const loopPath = (
  cx: number,
  cy: number,
  radius: number,
  seed: number,
  wobble = 0.07
) => {
  const points: [number, number][] = [];
  const steps = 22;
  const turns = 1.06;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = -2 + t * turns * Math.PI * 2;
    const r = radius * (1 + wander(t * 5, seed) * wobble + (t - 0.5) * wobble);
    points.push([cx + Math.cos(angle) * r * 1.03, cy + Math.sin(angle) * r]);
  }
  return curveThrough(points);
};

/** A ruled line that wasn't ruled. */
export const rulePath = (width: number, y: number, seed: number) => {
  const points: [number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    points.push([(i / 14) * width, y + wander(i * 0.7, seed) * 1.1]);
  }
  return curveThrough(points);
};

const curveThrough = (points: [number, number][]) => {
  const [first, ...rest] = points;
  let path = `M${round(first[0])} ${round(first[1])}`;
  for (let i = 0; i < rest.length - 1; i++) {
    const [x, y] = rest[i];
    const [nx, ny] = rest[i + 1];
    path += `Q${round(x)} ${round(y)} ${round((x + nx) / 2)} ${round((y + ny) / 2)}`;
  }
  const last = rest[rest.length - 1];
  return `${path}L${round(last[0])} ${round(last[1])}`;
};

export interface Line {
  left: number;
  right: number;
  /** The middle of the text, and the size of the stroke that covers it. */
  y: number;
  height: number;
}

/** How far along a line the ink goes. Null where there is none yet. */
export type Ink = { from: number; to: number } | null;

/** The share of the text that is marked, from 0 to 1. */
export const coverage = (lines: Line[], ink: Ink[]) => {
  const total = lines.reduce((sum, l) => sum + l.right - l.left, 0);
  if (total === 0) return 0;
  const done = ink.reduce((sum, i) => sum + (i ? i.to - i.from : 0), 0);
  return done / total;
};

/** Adds a movement of the pen along a line to the ink already there. */
export const addInk = (ink: Ink, line: Line, a: number, b: number): Ink => {
  const clamp = (x: number) => Math.min(line.right, Math.max(line.left, x));
  const from = clamp(Math.min(a, b));
  const to = clamp(Math.max(a, b));
  if (!ink) return to > from ? { from, to } : null;
  return { from: Math.min(ink.from, from), to: Math.max(ink.to, to) };
};
