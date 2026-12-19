import { loopPath, rulePath } from "@/lib/marker";
import type { Plot } from "./plants";

/*
 * The garden's flowers, drawn like the faces: an ink outline that wobbles, and colour
 * that doesn't quite line up with it.
 */

export interface Palette {
  ink: string;
  paper: string;
  leaf: string;
  water: string;
  yellow: string;
  mark: (name: string) => string;
}

export const readPalette = (): Palette => {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    ink: `rgb(${read("--foreground")})`,
    paper: `rgb(${read("--surface")})`,
    leaf: read("--mark-healing"),
    water: read("--water"),
    yellow: read("--mark-faith"),
    mark: (name) => read(`--mark-${name}`),
  };
};

/** A repeatable number between 0 and 1 for a plant. `n` picks which one. */
const vary = (seed: number, n: number) => {
  const s = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** How far `n` is through the stretch from `a` to `b`. */
const stage = (n: number, a: number, b: number) => clamp((n - a) / (b - a));
const LINE = 2.1;

interface Pen {
  ctx: CanvasRenderingContext2D;
  palette: Palette;
}

/** Colour first, a little off, then the outline. */
const shape = ({ ctx, palette }: Pen, path: Path2D, fill: string, scale = 1) => {
  ctx.save();
  ctx.translate(1.6 / scale, 1.4 / scale);
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.restore();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = LINE / scale;
  ctx.stroke(path);
};

const LEAF = new Path2D("M0 0C3-8 12-12 21-8 18 1 8 5 0 0Z");
const PETALS = [
  new Path2D("M0-3C-6-8-6-18 0-21 6-18 6-8 0-3Z"),
  new Path2D("M0-3C-5-7-7-16-1-21 5-20 7-9 0-3Z"),
];
const ROUND_PETAL = new Path2D("M0-2C-9-5-11-17-2-19 8-20 10-6 0-2Z");
const TULIP = new Path2D("M-12-20C-15-6-10 3 0 3 10 3 15-6 12-20L6-12 0-23-6-12Z");
const BELL = new Path2D("M0 0C-5 1-8 6-8 12L-3 10 0 13 3 10 8 12C8 6 5 1 0 0Z");

/** The kinds of flower. Each is drawn around the top of its stem, `open` from 0 to 1. */
const HEADS: ((pen: Pen, fill: string, seed: number, open: number) => void)[] = [
  // Daisy
  (pen, fill, seed, open) => {
    const count = 8;
    for (let i = 0; i < count; i++) {
      pen.ctx.save();
      pen.ctx.rotate((i / count) * Math.PI * 2 + (vary(seed, i) - 0.5) * 0.24);
      const length = (0.55 + 0.45 * open) * (0.92 + vary(seed, i + 9) * 0.18);
      pen.ctx.scale(0.45 + 0.55 * open, length);
      shape(pen, PETALS[i % 2], fill, length);
      pen.ctx.restore();
    }
    shape(pen, new Path2D(loopPath(0, 0, 5.6, seed)), pen.palette.yellow);
  },
  // Tulip
  (pen, fill, _seed, open) => {
    pen.ctx.scale(0.6 + 0.4 * open, 1);
    shape(pen, TULIP, fill);
  },
  // Five round petals
  (pen, fill, seed, open) => {
    for (let i = 0; i < 5; i++) {
      pen.ctx.save();
      pen.ctx.rotate((i / 5) * Math.PI * 2 + (vary(seed, i) - 0.5) * 0.2);
      pen.ctx.scale(0.6 + 0.4 * open, 0.6 + 0.4 * open);
      shape(pen, ROUND_PETAL, fill);
      pen.ctx.restore();
    }
    shape(pen, new Path2D(loopPath(0, 0, 4, seed)), pen.palette.paper);
  },
  // A ball of scribble
  (pen, fill, seed, open) => {
    const size = 13 * (0.6 + 0.4 * open);
    shape(pen, new Path2D(loopPath(0, -8, size, seed, 0.09)), fill);
    pen.ctx.lineWidth = 1.5;
    pen.ctx.stroke(new Path2D(loopPath(0.6, -8, size * 0.62, seed + 1, 0.2)));
    pen.ctx.stroke(new Path2D(loopPath(-0.4, -8, size * 0.26, seed + 2, 0.2)));
  },
  // Bells, hanging on either side
  (pen, fill, _seed, open) => {
    const { ctx } = pen;
    [
      [-12, 7, 1.05, 0.5],
      [12, -1, 1.05, -0.5],
      [0, -17, 1.25, 0],
    ].forEach(([x, y, size, turn]) => {
      ctx.save();
      ctx.translate(x * open, y);
      ctx.rotate(turn * open);
      ctx.scale(size, size);
      shape(pen, BELL, fill, size);
      ctx.restore();
    });
  },
];

/** How a plant is standing right now. */
export interface Pose {
  x: number;
  ground: number;
  /** 0 is a sprout and 1 is in bloom. May run a little over as it settles. */
  grown: number;
  /** How far the top leans, in pixels. */
  lean: number;
  /** 0 before it has come up, 1 once it has. */
  up: number;
  /** From 1 to 0 just after it blooms. */
  cheer: number;
}

const heightOf = ({ seed, colour }: Plot) =>
  colour ? 78 + vary(seed, 1) * 42 : 40 + vary(seed, 1) * 26;

const topOf = (plot: Plot, { x, ground, grown, lean, up }: Pose) => {
  const height = (13 + (heightOf(plot) - 13) * Math.max(0, grown)) * up;
  const bend = (vary(plot.seed, 2) - 0.5) * 16 * clamp(grown);
  return { x: x + bend + lean, y: ground - height, height, bend };
};

/** Where its flower is, for a butterfly to land on. */
export const perchOf = (plot: Plot, pose: Pose) => {
  const { x, y } = topOf(plot, pose);
  return { x, y: y - (plot.colour ? 13 : 8) };
};

export const drawPlant = (pen: Pen, plot: Plot, pose: Pose) => {
  const { ctx, palette } = pen;
  const { x, ground, grown, lean, up, cheer } = pose;
  const { seed, colour } = plot;
  if (up <= 0.02) return;
  const top = topOf(plot, pose);
  const bow = { x: x - top.bend * 0.7 + lean * 0.15, y: ground - top.height * 0.55 };
  const along = (t: number) => ({
    x: (1 - t) ** 2 * x + 2 * t * (1 - t) * bow.x + t * t * top.x,
    y: (1 - t) ** 2 * ground + 2 * t * (1 - t) * bow.y + t * t * top.y,
  });

  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = LINE;
  ctx.beginPath();
  ctx.moveTo(x, ground);
  ctx.quadraticCurveTo(bow.x, bow.y, top.x, top.y);
  ctx.stroke();

  // A sprout is two leaves at the top. As it grows they stay behind on the stem.
  const size = (colour ? 1 : 0.72) * (0.42 + 0.58 * stage(grown, 0, 0.6)) * up;
  [-1, 1].forEach((side) => {
    const at = along(1 - stage(grown, 0.05, 0.5) * (side === 1 ? 0.66 : 0.5));
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(side * (-0.18 - vary(seed, side + 4) * 0.3) + lean * 0.012);
    ctx.scale(side * size, size);
    shape(pen, LEAF, palette.leaf, size);
    ctx.restore();
  });

  // The bud comes first, and opens near the end.
  const bud = stage(grown, 0.38, 0.7);
  if (bud > 0) {
    const open = stage(grown, 0.66, 1);
    const over = Math.max(0, grown - 1);
    const scale = (colour ? 1 : 0.56) * bud * (0.5 + 0.5 * open + over * 1.6);
    const kind = colour ? Math.floor(vary(seed, 3) * HEADS.length) : 0;
    ctx.save();
    ctx.translate(top.x, top.y);
    ctx.rotate((top.bend + lean) * 0.02);
    ctx.scale(scale, scale);
    HEADS[kind](pen, colour ? palette.mark(colour) : palette.paper, seed, open);
    ctx.restore();
  }

  if (cheer > 0) {
    const perch = perchOf(plot, pose);
    const reach = (colour ? 25 : 17) + (1 - cheer) * 9;
    const length = 7 * Math.sin(cheer * Math.PI);
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const angle = -Math.PI / 2 + i * 0.55;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      ctx.moveTo(perch.x + dx * reach, perch.y + dy * reach);
      ctx.lineTo(perch.x + dx * (reach + length), perch.y + dy * (reach + length));
    }
    ctx.stroke();
  }
};

/** A line of earth with grass along it. Made once for each size. */
export const groundPath = (width: number, ground: number) => {
  const path = new Path2D(rulePath(width, ground, 11));
  for (let x = 14, i = 0; x < width - 8; x += 24 + vary(i, 6) * 46, i++) {
    const tall = 6 + vary(i, 7) * 7;
    path.addPath(
      new Path2D(
        `M${x} ${ground}q-1-${tall * 0.6}-4-${tall}M${x + 3} ${ground}q0-${tall * 0.7} 2-${tall * 1.25}M${x + 6} ${ground}q1-${tall * 0.4} 5-${tall * 0.7}`
      )
    );
  }
  return path;
};

const WING = new Path2D("M0 0C3-10 13-15 16-9 18-4 12 0 6 1 12 3 12 10 7 10 3 10 0 5 0 0Z");

/** `flap` is how open its wings are, from 0 to 1. */
export const drawButterfly = (
  pen: Pen,
  { x, y, flap, tilt, fill }: { x: number; y: number; flap: number; tilt: number; fill: string }
) => {
  const { ctx, palette } = pen;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.scale(side * (0.25 + 0.75 * flap), 1);
    shape(pen, WING, fill);
    ctx.restore();
  });
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = palette.ink;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 8);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(-1, -9, -4, -11);
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(1, -9, 4, -11);
  ctx.stroke();
  ctx.restore();
};
