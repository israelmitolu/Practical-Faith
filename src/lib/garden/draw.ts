import type { Category } from "@/lib/types";
import type { Plot } from "./plants";
import type { Sky } from "./sky";

/*
 * The garden's flowers, drawn as simply as the faces are. Flat shapes with no outline: a petal
 * is its own colour with a deeper one inside it.
 */

/** A flower's own colour, and the deeper one in the middle of it. */
type Hue = readonly [petal: string, heart: string];

/** For each topic, so a day's flower says what it was about. */
export const HUES: Record<Category, Hue> = {
  faith: ["#f6c343", "#dd9420"],
  peace: ["#82b4e0", "#4f86bd"],
  healing: ["#f3a7b8", "#d8708a"],
  protection: ["#8f97dc", "#636bbd"],
  prosperity: ["#f2a25c", "#d97a30"],
  wisdom: ["#b394d6", "#8765b2"],
  strength: ["#e57468", "#bf4742"],
  identity: ["#ec8db0", "#c9587f"],
  daily: ["#f4b39a", "#db7f62"],
};
const WILD: Hue = ["#eff2fb", "#a9b6d6"];
/** Which of HEADS each topic grows. */
const KINDS: Record<Category, number> = {
  faith: 0,
  peace: 5,
  healing: 2,
  protection: 3,
  prosperity: 4,
  wisdom: 1,
  strength: 4,
  identity: 1,
  daily: 0,
};
const GOLD = "#ffcf4a";
const GOLD_DEEP = "#dd8f1e";

export interface Palette {
  stem: string;
  leaf: string;
  leafDeep: string;
  ground: string;
  /** What the grass fades to at its tips, and the grass furthest back. */
  grass: string;
  grassDeep: string;
  grassFar: string;
  /** The same, when it's had no water. */
  dry: string;
  dryDeep: string;
  dryFar: string;
  dryGround: string;
  water: string;
  dark: boolean;
}

export const readPalette = (): Palette => {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => `rgb(${style.getPropertyValue(name).trim()})`;
  return {
    stem: read("--garden-stem"),
    leaf: read("--garden-leaf"),
    leafDeep: read("--garden-leaf-deep"),
    ground: read("--garden-ground"),
    grass: read("--garden-grass"),
    grassDeep: read("--garden-grass-deep"),
    grassFar: read("--garden-grass-far"),
    dry: read("--garden-dry"),
    dryDeep: read("--garden-dry-deep"),
    dryFar: read("--garden-dry-far"),
    dryGround: read("--garden-dry-ground"),
    water: read("--garden-water"),
    dark: document.documentElement.classList.contains("dark"),
  };
};

/** A repeatable number between 0 and 1 for a plant. `n` picks which one. */
const vary = (seed: number, n: number) => {
  const s = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** The red, green and blue of a colour written as "#f6c343" or "rgb(1 2 3)". */
const partsOf = (colour: string) =>
  colour[0] === "#"
    ? [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16))
    : (colour.match(/\d+/g) ?? []).map(Number);

/** A colour some of the way from one to another. */
export const mix = (from: string, to: string, amount: number) => {
  if (amount <= 0) return from;
  const other = partsOf(to);
  return `rgb(${partsOf(from)
    .map((part, i) => Math.round(part + (other[i] - part) * amount))
    .join(" ")})`;
};
/** How far `n` is through the stretch from `a` to `b`. */
const stage = (n: number, a: number, b: number) => clamp((n - a) / (b - a));

interface Pen {
  ctx: CanvasRenderingContext2D;
  palette: Palette;
}

const fill = ({ ctx }: Pen, path: Path2D, colour: string) => {
  ctx.fillStyle = colour;
  ctx.fill(path);
};

const dot = ({ ctx }: Pen, x: number, y: number, r: number, colour: string) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

/** The same petal all the way round, with what's deeper inside it drawn after them all. */
const ring = (pen: Pen, count: number, turn: number, width: number, length: number, petal: Path2D, colour: string) => {
  for (let i = 0; i < count; i++) {
    pen.ctx.save();
    pen.ctx.rotate(turn + (i / count) * Math.PI * 2);
    pen.ctx.scale(width, length);
    fill(pen, petal, colour);
    pen.ctx.restore();
  }
};

const LEAF = new Path2D("M0 0C4-9 14-14 25-10 21 1 10 6 0 0Z");
const LEAF_HALF = new Path2D("M0 0C9-1 17-5 25-10 21 1 10 6 0 0Z");
const SLIM = new Path2D("M0-2C-4.4-8-4.6-17 0-21 4.6-17 4.4-8 0-2Z");
const ROUND = new Path2D("M0 0C-9-4-12.4-15-6-19.4-3-21.4-1-19.6 0-18.6 1-19.6 3-21.4 6-19.4 12.4-15 9-4 0 0Z");
const WIDE = new Path2D("M0 1C-13-3-17-15-9-20.6-4-23.6 4-23.6 9-20.6 17-15 13-3 0 1Z");
const TULIP_BACK = new Path2D("M-11-19C-8-15-5-22 0-25 5-22 8-15 11-19 13-6 9 2 0 2S-13-6-11-19Z");
const TULIP_SIDE = new Path2D("M0 2C-10 2-15-7-12.6-21-5-17 0-9 0 2Z");
const TULIP_FRONT = new Path2D("M0 2.4C-7 0-7.6-11 0-19 7.6-11 7 0 0 2.4Z");
const BELL = new Path2D("M0 0C-5 1-8 6-8.4 12.4L-4 10.6 0 13.4 4 10.6 8.4 12.4C8 6 5 1 0 0Z");
const BELL_LIP = new Path2D("M-7.4 8.2-8.4 12.4-4 10.6 0 13.4 4 10.6 8.4 12.4 7.4 8.2C3 10-3 10-7.4 8.2Z");

/** The kinds of flower. Each is drawn around the top of its stem, `open` from 0 to 1. */
const HEADS: ((pen: Pen, hue: Hue, seed: number, open: number) => void)[] = [
  // Daisy
  (pen, [petal, heart], seed, open) => {
    const [width, length, turn] = [0.5 + 0.5 * open, 0.5 + 0.5 * open, vary(seed, 5)];
    ring(pen, 12, turn + 0.26, width, length * 0.94, SLIM, heart);
    ring(pen, 12, turn, width, length, SLIM, petal);
    dot(pen, 0, 0, 5.8, GOLD_DEEP);
    dot(pen, -0.5, -0.7, 4.6, GOLD);
  },
  // Tulip
  (pen, [petal, heart], _seed, open) => {
    pen.ctx.scale(0.66 + 0.34 * open, 1);
    fill(pen, TULIP_BACK, heart);
    fill(pen, TULIP_SIDE, petal);
    pen.ctx.save();
    pen.ctx.scale(-1, 1);
    fill(pen, TULIP_SIDE, petal);
    pen.ctx.restore();
    pen.ctx.globalAlpha *= 0.55;
    fill(pen, TULIP_FRONT, heart);
    pen.ctx.globalAlpha /= 0.55;
  },
  // Cherry blossom
  (pen, [petal, heart], seed, open) => {
    const size = 0.5 + 0.5 * open;
    const turn = vary(seed, 5);
    ring(pen, 5, turn, size, size, ROUND, petal);
    ring(pen, 5, turn, size * 0.42, size * 0.56, SLIM, heart);
    for (let i = 0; i < 5; i++) {
      const angle = turn + 0.63 + (i / 5) * Math.PI * 2;
      dot(pen, Math.sin(angle) * 6.6 * size, -Math.cos(angle) * 6.6 * size, 1.3, GOLD);
    }
    dot(pen, 0, 0, 2.8, GOLD);
  },
  // Allium: a ball of little ones, placed as a sunflower places its seeds
  (pen, [petal, heart], _seed, open) => {
    const radius = 16 * (0.5 + 0.5 * open);
    dot(pen, 0, -9, radius * 0.82, heart);
    for (let i = 46; i > 0; i--) {
      const away = Math.sqrt(i / 46) * radius;
      const angle = i * 2.39996;
      dot(pen, Math.cos(angle) * away, -9 + Math.sin(angle) * away, 2.5, i % 3 ? petal : heart);
    }
  },
  // Poppy
  (pen, [petal, heart], seed, open) => {
    const size = 0.5 + 0.5 * open;
    const turn = vary(seed, 5) * 1.5;
    ring(pen, 2, turn, size, size, WIDE, heart);
    ring(pen, 2, turn + Math.PI / 2, size, size * 0.96, WIDE, petal);
    ring(pen, 9, turn, 0.34, 0.42, SLIM, "#2b2338");
    dot(pen, 0, 0, 3.6, "#2b2338");
    dot(pen, 0, 0, 1.6, GOLD);
  },
  // Bells, hanging on either side
  (pen, [petal, heart], _seed, open) => {
    const { ctx, palette } = pen;
    ctx.strokeStyle = palette.stem;
    ctx.lineWidth = 2;
    for (const [x, y, size, turn] of [
      [-13, 8, 1, 0.5],
      [13, 0, 1, -0.5],
      [0, -16, 1.25, 0],
    ]) {
      ctx.beginPath();
      ctx.moveTo(0, Math.min(y + 4, 2));
      ctx.quadraticCurveTo(x * open * 0.6, y - 5, x * open, y + 1);
      ctx.stroke();
      ctx.save();
      ctx.translate(x * open, y);
      ctx.rotate(turn * open);
      ctx.scale(size, size);
      fill(pen, BELL, petal);
      fill(pen, BELL_LIP, heart);
      ctx.restore();
    }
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
  /** How dried out it is, and how far its head has dropped, from 0 to 1. */
  dry: number;
  nod: number;
}

/** As tall as this before any water, to be seen over the grass in front. */
const SPROUT = 24;
const heightOf = ({ seed, colour }: Plot) =>
  colour ? 78 + vary(seed, 1) * 38 : 48 + vary(seed, 1) * 18;

const topOf = (plot: Plot, { x, ground, grown, lean, up, dry, nod }: Pose) => {
  const height = (SPROUT + (heightOf(plot) - SPROUT) * Math.max(0, grown)) * up * (1 - dry * 0.12);
  const bend = (vary(plot.seed, 2) - 0.5) * 11 * clamp(grown);
  // A head that drops goes over to the side its stem already leans to.
  const side = bend < 0 ? -1 : 1;
  const over = side * nod * height * 0.24;
  return { x: x + bend + lean + over, y: ground - height * (1 - nod * 0.2), height, bend, side };
};

/** Where its flower is, for a butterfly to land on. */
export const perchOf = (plot: Plot, pose: Pose) => {
  const { x, y } = topOf(plot, pose);
  return { x, y: y - (plot.colour ? 13 : 8) };
};

const WITHERED = "#a98a5b";
const WITHERED_HEART = "#7d6140";

export const drawPlant = ({ ctx, palette: fresh }: Pen, plot: Plot, pose: Pose) => {
  const { x, ground, grown, lean, up, cheer, dry, nod } = pose;
  const { seed, colour } = plot;
  if (up <= 0.02) return;
  const palette = dry
    ? {
        ...fresh,
        stem: mix(fresh.stem, fresh.dryDeep, dry * 0.85),
        leaf: mix(fresh.leaf, fresh.dry, dry * 0.85),
        leafDeep: mix(fresh.leafDeep, fresh.dryDeep, dry * 0.85),
      }
    : fresh;
  const pen = { ctx, palette };
  const [petal, heart] = colour ? HUES[colour] : WILD;
  const hue: Hue = [mix(petal, WITHERED, dry * 0.6), mix(heart, WITHERED_HEART, dry * 0.6)];
  const top = topOf(plot, pose);
  const bow = { x: x - top.bend * 0.7 + lean * 0.15, y: ground - top.height * (0.55 + nod * 0.58) };
  const along = (t: number) => ({
    x: (1 - t) ** 2 * x + 2 * t * (1 - t) * bow.x + t * t * top.x,
    y: (1 - t) ** 2 * ground + 2 * t * (1 - t) * bow.y + t * t * top.y,
  });

  ctx.strokeStyle = palette.stem;
  ctx.lineWidth = colour ? 2.7 : 2.1;
  ctx.beginPath();
  ctx.moveTo(x, ground + 2);
  ctx.quadraticCurveTo(bow.x, bow.y, top.x, top.y);
  ctx.stroke();

  // A sprout is two leaves at the top. As it grows they stay behind on the stem.
  const size = (colour ? 0.92 : 0.66) * (0.46 + 0.54 * stage(grown, 0, 0.6)) * up;
  [-1, 1].forEach((side) => {
    const at = along(1 - stage(grown, 0.05, 0.5) * (side === 1 ? 0.72 : 0.56));
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(side * (-0.24 - vary(seed, side + 4) * 0.34) + lean * 0.012);
    ctx.scale(side * size, size);
    fill(pen, LEAF, palette.leaf);
    fill(pen, LEAF_HALF, palette.leafDeep);
    ctx.restore();
  });

  // The bud comes first, and opens near the end.
  const bud = stage(grown, 0.38, 0.7);
  if (bud > 0) {
    // A dry one hangs half open, rather than closing up.
    const open = Math.max(stage(grown, 0.66, 1), dry * 0.4);
    const over = Math.max(0, grown - 1);
    const scale =
      (colour ? 1 : 0.56) * Math.max(bud * (0.5 + 0.5 * open + over * 1.6), dry * 0.72);
    const kind = colour ? KINDS[colour] : 0;
    ctx.save();
    ctx.translate(top.x, top.y);
    ctx.rotate((top.bend + lean) * 0.02 + top.side * nod * 2.1);
    ctx.scale(scale, scale);
    HEADS[kind](pen, hue, seed, open);
    ctx.restore();
  }

  // Pollen, let go as it opens.
  if (cheer > 0) {
    const perch = perchOf(plot, pose);
    const away = 1 - cheer;
    ctx.globalAlpha = Math.sin(cheer * Math.PI);
    for (let i = 0; i < 7; i++) {
      const angle = -Math.PI / 2 + (i - 3) * 0.5 + (vary(seed, i) - 0.5) * 0.3;
      const reach = (colour ? 20 : 12) + away * (16 + vary(seed, i + 9) * 16);
      dot(
        pen,
        perch.x + Math.cos(angle) * reach,
        perch.y + Math.sin(angle) * reach - away * 6,
        1.4 + vary(seed, i + 3) * 1.5,
        i % 2 ? GOLD : hue[0]
      );
    }
    ctx.globalAlpha = 1;
  }
};

/*
 * The grass. Drawing every blade for every frame is too much for a wide screen, so a few tufts of
 * each kind are drawn once, and those are what's planted and what leans.
 */
interface Kind {
  /** How many blades a tuft has, and how far they're spread. */
  blades: number;
  spread: number;
  /** How far it is from one tuft to the next. */
  apart: number;
  /** The tallest a blade can be, and how far it can bend. */
  tallest: number;
  reach: number;
  grow: (i: number) => { tall: number; bend: number; wide: number; seeded?: boolean };
}

const TUFTS = 9;
const FAR: Kind = {
  blades: 5,
  spread: 60,
  apart: 30,
  tallest: 116,
  reach: 26,
  grow: (i) => {
    const seeded = vary(i, 33) > 0.68;
    return { tall: (seeded ? 62 : 40) + vary(i, 32) * 42, bend: (vary(i, 34) - 0.4) * 34, wide: 1.6, seeded };
  },
};
const MIDDLE: Kind = {
  blades: 7,
  spread: 34,
  apart: 16,
  tallest: 54,
  reach: 16,
  grow: (i) => ({ tall: 17 + vary(i, 41) * 34, bend: (vary(i, 42) - 0.45) * 26, wide: 2.6 + vary(i, 43) * 1.6 }),
};
const FRONT: Kind = {
  blades: 7,
  spread: 34,
  apart: 16,
  tallest: 28,
  reach: 10,
  grow: (i) => ({ tall: 7 + vary(i, 51) * 18, bend: (vary(i, 52) - 0.5) * 16, wide: 2.8 + vary(i, 53) * 1.8 }),
};

/** The tufts of one kind, side by side on a canvas. */
interface Tufts {
  kind: Kind;
  canvas: HTMLCanvasElement;
  dense: number;
}

/** How much of a blade's foot is drawn below the ground, so that none shows a gap. */
const BURIED = 2;
const cellOf = ({ spread, reach, tallest }: Kind) => ({ wide: spread + reach * 2, high: tallest + BURIED });

const addBlade = (path: Path2D, x: number, ground: number, { tall, bend, wide, seeded }: ReturnType<Kind["grow"]>) => {
  const top = { x: x + bend, y: ground - tall };
  const bow = { x: x + bend * 0.12, y: ground - tall * 0.6 };
  path.moveTo(x - wide / 2, ground + BURIED);
  path.quadraticCurveTo(bow.x - wide / 2, bow.y, top.x, top.y);
  path.quadraticCurveTo(bow.x + wide / 2, bow.y, x + wide / 2, ground + BURIED);
  path.closePath();
  if (!seeded) return;
  // Along the top of the stalk, on alternate sides, smaller towards the tip.
  const lean = Math.atan2(top.x - bow.x, bow.y - top.y);
  for (let i = 0; i < 8; i++) {
    const t = 1 - i * 0.045;
    const side = i % 2 ? 1 : -1;
    const size = 1.9 + i * 0.16;
    const turn = lean + side * 0.45;
    const cx = (1 - t) ** 2 * x + 2 * t * (1 - t) * bow.x + t * t * top.x + side * 1.7;
    const cy = (1 - t) ** 2 * ground + 2 * t * (1 - t) * bow.y + t * t * top.y - 1.5;
    path.moveTo(cx + Math.cos(turn) * size * 0.45, cy + Math.sin(turn) * size * 0.45);
    path.ellipse(cx, cy, size * 0.45, size, turn, 0, Math.PI * 2);
  }
};

const tuftsOf = (kind: Kind, foot: string, tip: string, dense: number): Tufts => {
  const { wide, high } = cellOf(kind);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(wide * TUFTS * dense);
  canvas.height = Math.ceil(high * dense);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { kind, canvas, dense };
  ctx.scale(dense, dense);
  const colour = ctx.createLinearGradient(0, kind.tallest, 0, kind.tallest * 0.2);
  colour.addColorStop(0, foot);
  colour.addColorStop(1, tip);
  ctx.fillStyle = colour;
  const path = new Path2D();
  for (let i = 0; i < TUFTS * kind.blades; i++) {
    const from = Math.floor(i / kind.blades) * wide + kind.reach;
    const along = (((i % kind.blades) + vary(i, 30)) / kind.blades) * kind.spread;
    addBlade(path, from + along, kind.tallest, kind.grow(i));
  }
  ctx.fill(path);
  return { kind, canvas, dense };
};

/** Long stalks behind, a thick middle, and short blades over the feet of the flowers. */
export const grassOf = (palette: Palette, dense: number, dry = false) => {
  const { ground, grass, grassDeep, grassFar, dryGround, dryDeep, dryFar } = palette;
  return dry
    ? {
        far: tuftsOf(FAR, dryFar, dryFar, dense),
        middle: tuftsOf(MIDDLE, dryDeep, palette.dry, dense),
        front: tuftsOf(FRONT, dryGround, dryDeep, dense),
      }
    : {
        far: tuftsOf(FAR, grassFar, grassFar, dense),
        middle: tuftsOf(MIDDLE, grassDeep, grass, dense),
        front: tuftsOf(FRONT, ground, grassDeep, dense),
      };
};

interface Place {
  width: number;
  ground: number;
  /** How far something as tall as a flower is pushed over at a place. */
  sway: (x: number) => number;
  /** How dried out it is at a place, from 0 to 1. */
  dryAt: (x: number) => number;
}

/** `straw` is the same grass dried out, drawn over the green as far as it has dried. */
export const drawGrass = (
  { ctx }: Pen,
  { kind, canvas, dense }: Tufts,
  straw: Tufts | null,
  { width, ground, sway, dryAt }: Place
) => {
  const { wide, high } = cellOf(kind);
  for (let i = 0; (i - 1) * kind.apart < width; i++) {
    const x = i * kind.apart + (vary(i, 35) - 0.5) * kind.apart * 0.5;
    const which = Math.floor(vary(i, 36) * TUFTS);
    const size = 0.84 + vary(i, 37) * 0.16;
    const way = vary(i, 38) > 0.5 ? size : -size;
    ctx.save();
    ctx.transform(1, 0, -sway(x) / 70, 1, x, ground);
    const dry = straw ? dryAt(x) : 0;
    ctx.scale(way, size * (1 - dry * 0.16));
    const tuft = (from: HTMLCanvasElement) =>
      ctx.drawImage(
        from,
        which * wide * dense, 0, wide * dense, high * dense,
        -wide / 2, -kind.tallest, wide, high
      );
    if (dry < 1) tuft(canvas);
    if (straw && dry > 0) {
      ctx.globalAlpha = dry;
      tuft(straw.canvas);
    }
    ctx.restore();
  }
};

const WING = new Path2D("M0 0C3-10 13-16 17-10 19-4 12 0 6 1 12 3 12 11 7 11 3 11 0 5 0 0Z");
const WING_SPOT = new Path2D("M4-3C7-8 12-10.6 14-8 15-5 10-2.4 4-3Z");

/** `flap` is how open its wings are, from 0 to 1. */
export const drawButterfly = (
  pen: Pen,
  { x, y, flap, tilt }: { x: number; y: number; flap: number; tilt: number }
) => {
  const { ctx } = pen;
  const body = pen.palette.dark ? "#f4e6cf" : "#3b2a22";
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(0.9, 0.9);
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.scale(side * (0.25 + 0.75 * flap), 1);
    fill(pen, WING, "#ff9d4d");
    fill(pen, WING_SPOT, "#ffd98a");
    ctx.restore();
  });
  ctx.strokeStyle = body;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 8);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(-1, -9, -4, -11);
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(1, -9, 4, -11);
  ctx.stroke();
  ctx.restore();
};

/** What comes out over a garden in bloom at night, in place of the sun. */
export const drawFireflies = (
  { ctx }: Pen,
  { width, height, time, glow }: { width: number; height: number; time: number; glow: number }
) => {
  if (glow <= 0) return;
  for (let i = 0; i < 9; i++) {
    const x = ((vary(i, 1) + Math.sin(time * (0.12 + vary(i, 2) * 0.1) + i) * 0.07) * 0.94 + 0.03) * width;
    const y = height * (0.42 + vary(i, 3) * 0.4) + Math.sin(time * 0.6 + i * 2) * 12;
    const light = glow * clamp(0.5 + Math.sin(time * (0.9 + vary(i, 4)) + i * 3) * 0.7);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 11);
    halo.addColorStop(0, `rgb(255 236 150 / ${light * 0.9})`);
    halo.addColorStop(0.18, `rgb(255 224 110 / ${light * 0.5})`);
    halo.addColorStop(1, "rgb(255 214 90 / 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 11, y - 11, 22, 22);
  }
};

/** The sun by day, and the moon and stars at night, behind everything else. */
export const drawSky = (
  { ctx, palette }: Pen,
  { phase, along, moon }: Sky,
  { width, ground, time }: { width: number; ground: number; time: number }
) => {
  const x = width * (0.08 + along * 0.84);
  const y = ground - 26 - Math.sin(along * Math.PI) * (ground - 74);
  if (phase !== "night") {
    const low = phase !== "day";
    const sun = low ? "255 176 116" : "255 214 120";
    const halo = ctx.createRadialGradient(x, y, 8, x, y, 44);
    halo.addColorStop(0, `rgb(${sun} / ${palette.dark ? 0.3 : 0.5})`);
    halo.addColorStop(1, `rgb(${sun} / 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(x - 44, y - 44, 88, 88);
    dot({ ctx, palette }, x, y, 14, `rgb(${sun})`);
    return;
  }
  for (let i = 0; i < width / 16; i++) {
    const shine = 0.55 + Math.sin(time * (0.7 + vary(i, 61)) + i * 2.4) * 0.35;
    ctx.globalAlpha = shine * (palette.dark ? 0.9 : 1);
    const at = { x: vary(i, 62) * width, y: vary(i, 63) * ground * 0.72 };
    dot({ ctx, palette }, at.x, at.y, 0.7 + vary(i, 64) * 0.8, "#ffffff");
  }
  ctx.globalAlpha = 1;
  // The dark side, then as much of the light side as there is tonight.
  const size = 13;
  dot({ ctx, palette }, x, y, size, palette.dark ? "#2b3557" : "#b9c4e4");
  const waxing = moon < 0.5;
  const edge = Math.cos(moon * Math.PI * 2) * size;
  ctx.fillStyle = palette.dark ? "#f3ecd6" : "#fffbee";
  ctx.beginPath();
  ctx.arc(x, y, size, -Math.PI / 2, Math.PI / 2, !waxing);
  ctx.ellipse(x, y, Math.abs(edge), size, 0, Math.PI / 2, -Math.PI / 2, waxing === edge > 0);
  ctx.fill();
};

/** Over a garden that has just come back. */
export const drawRainbow = ({ ctx }: Pen, { x, ground, strength }: { x: number; ground: number; strength: number }) => {
  ctx.lineWidth = 5;
  ctx.lineCap = "butt";
  ["#e9796d", "#f3ab63", "#f6d266", "#85c492", "#7fb0de", "#a48fd6"].forEach((colour, i) => {
    ctx.globalAlpha = strength * 0.55;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    // It's drawn from one end to the other.
    ctx.arc(x, ground, ground - 14 - i * 5, Math.PI, Math.PI * (1 + Math.min(1, strength * 1.4)));
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.lineCap = "round";
};

/** What flowers say in their sleep. `n` is which of them it's from. */
export const drawSnore = ({ ctx, palette }: Pen, { x, y, time, n }: { x: number; y: number; time: number; n: number }) => {
  ctx.fillStyle = palette.dark ? "#c9d4f2" : "#6b78a8";
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.32 + i * 0.5 + n * 0.27) % 1;
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
    ctx.font = `600 ${8 + t * 6}px "Hanken Grotesk Variable", sans-serif`;
    ctx.fillText("z", x + 8 + t * 9 + Math.sin(t * 7) * 2, y - 8 - t * 24);
  }
  ctx.globalAlpha = 1;
};

const SHELL = "#c98a5a";
const SHELL_DEEP = "#9a6038";
const SNAIL_SKIN = "#d9c58f";

/** It moves in once it's dry. Shades by day, and eyes shut at night. `way` is 1 facing right. */
export const drawSnail = (
  { ctx }: Pen,
  { x, y, way, time, night }: { x: number; y: number; way: number; time: number; night: boolean }
) => {
  const stretch = 1 + Math.sin(time * 3) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(way * 1.15, 1.15);
  // The foot, and up into the neck and head.
  ctx.fillStyle = SNAIL_SKIN;
  ctx.fill(new Path2D(`M${-16 * stretch} 0C-10-4 4-5 9-6 10-10 11-15 15-15 20-15 21-9 18-5 16-1 13 0 8 0Z`));
  ctx.strokeStyle = SNAIL_SKIN;
  ctx.lineWidth = 1.7;
  const wave = Math.sin(time * 2.2) * 0.8;
  ctx.stroke(new Path2D(`M14-13Q13-18 ${12 + wave}-21M17.500-13Q18-18 ${19.5 + wave}-21`));
  const eye = (at: number) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(at + wave, -21.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  };
  eye(12);
  eye(19.5);
  ctx.fillStyle = ctx.strokeStyle = "#2b2a26";
  if (night) {
    ctx.lineWidth = 1.1;
    for (const at of [12, 19.5]) {
      ctx.beginPath();
      ctx.arc(at + wave, -22, 1.5, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  } else {
    // Sunglasses.
    ctx.lineWidth = 1.1;
    ctx.fill(new Path2D(`M${9.2 + wave}-23.400h5.600q.3 4.200-2.800 4.200t-2.800-4.200ZM${16.7 + wave}-23.400h5.600q.3 4.200-2.800 4.200t-2.800-4.200Z`));
    ctx.stroke(new Path2D(`M${14 + wave}-22.800h3.500`));
  }
  ctx.lineWidth = 0.9;
  ctx.stroke(new Path2D("M16-7.500Q18-6.500 19.300-8.400"));
  ctx.fillStyle = SHELL;
  ctx.beginPath();
  ctx.arc(-3, -11, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = SHELL_DEEP;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const turn = i * 0.28;
    const far = 0.6 + i * 0.19;
    ctx.lineTo(-3 + Math.cos(turn) * far, -11 + Math.sin(turn) * far);
  }
  ctx.stroke();
  ctx.restore();
};

/** A ball of scribble. */
export const drawTumbleweed = (
  { ctx, palette }: Pen,
  { x, y, turn }: { x: number; y: number; turn: number }
) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(1.3, 1.3);
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 11; i++) {
    ctx.strokeStyle = i % 2 ? palette.dryDeep : mix(palette.dryDeep, "#5f4526", 0.5);
    ctx.beginPath();
    ctx.ellipse(
      (vary(i, 71) - 0.5) * 6, (vary(i, 72) - 0.5) * 6,
      9 + vary(i, 73) * 6, 5 + vary(i, 74) * 9,
      vary(i, 75) * Math.PI, 0, Math.PI * (1.3 + vary(i, 76) * 0.7)
    );
    ctx.stroke();
  }
  ctx.restore();
};
