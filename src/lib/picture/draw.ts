import "./fonts.css";
import { LOGO } from "@/components/Logo";
import { HOME } from "@/lib/address";
import { categoriesOf } from "@/lib/data";
import { fitText, fitTogether } from "@/lib/fit-text";
import { seedFrom, strokePath } from "@/lib/marker";
import { plain } from "@/lib/rich-text";
import type { Around } from "@/lib/share";
import { isBuiltIn, type Confession } from "@/lib/types";
import { shadeNeeded, shadeOf, type Rgb } from "./contrast";
import {
  FONTS,
  INKS,
  SHAPES,
  SIZE,
  type Align,
  type Design,
  type Font,
  type Shape,
} from "./design";
import { pictureUrl } from "./pictures";

/*
 * Draws a confession on a picture. The cards on the home page, the preview and the file
 * that's shared all come from here, so they're always the same.
 */

const SMALL = '"Figtree Variable"';
/** The app's address at the bottom: there to be read, but not to pull at the eye. */
const ADDRESS = 25;
const FOOT = 36;
/** The words under a theme, and the room between them. */
const SUPPORT_LEADING = 1.42;
const SUPPORT_GAP = 36;
/** A scripture's reference: its size, how far it is below the words, and the room it takes. */
const REFERENCE = { size: 36, drop: 74, room: 92 };
/** The same in smaller letters. */
const SMALL_REFERENCE = { size: 28, drop: 36, room: 48 };
/** A theme, not a sentence. */
const SHORT = 60;

const loaded = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (url: string) => {
  let image = loaded.get(url);
  if (!image) {
    const element = new Image();
    element.src = url;
    image = element.decode().then(() => element);
    image.catch(() => loaded.delete(url));
    loaded.set(url, image);
  }
  return image;
};

interface Options extends Around {
  confession: Confession;
  design: Design;
  shape: Shape;
  /** Their own photo, when that's the background. */
  photo?: ImageBitmap | null;
  /** How wide to draw it, in pixels. */
  width?: number;
  /** Leave the words out, for a page that lays its own over the picture. */
  wordless?: boolean;
}

/** Where the words go, in the units of SHAPES. */
export interface Words {
  lines: string[];
  font: Font;
  size: number;
  top: number;
  margin: number;
  align: Align;
  colour: string;
  /** What they're on. Undefined when that's plain paper. */
  on?: "dark" | "light";
}

const css = (rgb: Rgb, alpha = 1) => `rgb(${rgb.join(" ")} / ${alpha})`;

/** Fills the canvas with the middle of a picture. */
const cover = (
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  from: { width: number; height: number },
  to: { width: number; height: number }
) => {
  const scale = Math.max(to.width / from.width, to.height / from.height);
  const [width, height] = [from.width * scale, from.height * scale];
  ctx.drawImage(image, (to.width - width) / 2, (to.height - height) / 2, width, height);
};

/** Fine enough to notice a branch behind the words. */
const GRID = 48;

/** Some pixels from part of what's drawn so far. */
const sample = (
  canvas: HTMLCanvasElement,
  scale: number,
  box: { x: number; y: number; width: number; height: number }
) => {
  const small = document.createElement("canvas");
  small.width = small.height = GRID;
  const ctx = small.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    canvas,
    box.x * scale,
    box.y * scale,
    box.width * scale,
    box.height * scale,
    0,
    0,
    GRID,
    GRID
  );
  const { data } = ctx.getImageData(0, 0, GRID, GRID);
  const pixels: Rgb[] = [];
  for (let i = 0; i < data.length; i += 4) pixels.push([data[i], data[i + 1], data[i + 2]]);
  return pixels;
};

const tidy = (text: string) => plain(text).replace(/\s*\n\s*/g, "\n").trim();

/** Resolves to a finished canvas. Without its picture, offline, it falls back to paper. */
export const drawPicture = async ({
  confession,
  design,
  shape,
  photo,
  title,
  support = [],
  width: outputWidth = SHAPES[shape].width,
  wordless = false,
}: Options): Promise<{ canvas: HTMLCanvasElement; words: Words }> => {
  const { width, height, margin, top } = SHAPES[shape];
  const font: Font = FONTS[design.font];
  const fontAt = (size: number) => `${font.style} ${size}px "${font.family}"`.trim();
  const typed = tidy(confession.text);
  const referenceOf = (from: Confession) => (isBuiltIn(from) ? from.scripture : "");
  const scripture = referenceOf(confession);
  const under = support.map((from) => ({ text: tidy(from.text), scripture: referenceOf(from) }));
  const text = font.capitals ? typed.toLocaleUpperCase() : typed;

  const url = pictureUrl(design.background, outputWidth);
  // A canvas doesn't wait for fonts, or fetch the letters a name like Ọláṣadé needs.
  const [image] = await Promise.all([
    url ? loadImage(url).catch(() => null) : null,
    document.fonts.load(fontAt(40), `${text}…`).catch(() => {}),
    document.fonts.load(`40px ${SMALL}`, `${title ?? ""}${under.map(({ text }) => text).join("")} `).catch(() => {}),
  ]);

  const canvas = document.createElement("canvas");
  const scale = outputWidth / width;
  canvas.width = Math.round(outputWidth);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.scale(scale, scale);

  const smallAt = (size: number) => `500 ${size}px ${SMALL}`;
  const measureIn = (fontFor: (size: number) => string) => (line: string, at: number) => {
    ctx.font = fontFor(at);
    return ctx.measureText(line).width;
  };
  const foot = height - top;
  // Scriptures under another need to leave it more room than those under a theme.
  const underTheme = typed.length <= SHORT;
  const small = under.length > 1 || !underTheme;
  const supporting = fitTogether({
    texts: under.map(({ text }) => text),
    width: width - margin * 2,
    height: (height - top * 2) * (underTheme ? 0.44 : 0.26),
    max: !small ? 42 : underTheme ? 38 : 32,
    min: small ? 28 : 30,
    leading: SUPPORT_LEADING,
    measure: measureIn(smallAt),
  });
  const supportStep = supporting.size * SUPPORT_LEADING;
  const reference = small ? SMALL_REFERENCE : REFERENCE;
  let below = scripture ? REFERENCE.room : 0;
  /** What's under the words, and how far below them each part starts. */
  const parts = under.map((part, i) => {
    const from = below + SUPPORT_GAP;
    const lines = supporting.lines[i];
    const to = from + lines.length * supportStep;
    below = to + (part.scripture ? reference.room : 0);
    return { lines, from, to, scripture: part.scripture };
  });
  const above = title ? 96 : 0;
  const space = foot - top - FOOT - 70 - below - above;
  const fit = (max: number, min: number) =>
    fitText({
      text,
      width: width - margin * 2,
      height: space,
      max,
      min,
      leading: font.leading,
      measure: measureIn(fontAt),
    });
  // A few words under a title can be bigger than usual, but not so big that one is cut.
  const longest = Math.max(...text.split(/\s+/).map((word) => measureIn(fontAt)(word, 100)));
  const max =
    title && text.length <= SHORT
      ? Math.floor(Math.min(font.max * 1.5, ((width - margin * 2) * 100) / longest))
      : font.max;
  const largest = fit(max, 32);
  const chosen = Math.max(28, Math.round(largest.size * design.size));
  const { size, lines } = design.size === SIZE.max ? largest : fit(chosen, chosen);

  const step = size * font.leading;
  const tall = lines.length * step;
  const start = top + above + (space - tall) * { top: 0, middle: 0.5, bottom: 1 }[design.place];
  const centred = design.align === "center";
  const x = centred ? width / 2 : margin;
  const baseline = (line: number) => start + (line + 0.5) * step + size * font.drop;

  const background = design.background === "own" ? photo : image;
  let ink: string;
  let quiet: string;
  let logo: string;

  if (background) {
    cover(
      ctx,
      background,
      background instanceof HTMLImageElement
        ? { width: background.naturalWidth, height: background.naturalHeight }
        : background,
      { width, height }
    );
    const { rgb, on } = INKS[design.ink];
    const look = (y: number, tallness: number) =>
      sample(canvas, scale, { x: margin, y, width: width - margin * 2, height: tallness });
    const wordsOn = look(start - above, above + tall + below);
    const shade = shadeOf(wordsOn, on);
    const behindWords = shadeNeeded(wordsOn, rgb, shade);
    const behindFoot = shadeNeeded(look(foot - FOOT, FOOT), rgb, shade);
    const edge = behindWords * 0.4;

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    const stop = (y: number, amount: number) =>
      gradient.addColorStop(Math.min(1, Math.max(0, y / height)), css(shade, amount));
    stop(0, edge);
    stop(start - above - 170, edge);
    stop(start - above - 10, behindWords);
    stop(start + tall + below, behindWords);
    const gap = foot - FOOT - 10;
    if (gap > start + tall + below + 170) stop(start + tall + below + 170, edge);
    stop(Math.max(gap, start + tall + below), behindFoot);
    stop(height, behindFoot);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ink = quiet = logo = css(rgb);
  } else {
    const style = getComputedStyle(document.documentElement);
    const colour = (name: string) => `rgb(${style.getPropertyValue(`--${name}`).trim()})`;
    const [category] = categoriesOf(confession);
    const seed = seedFrom(confession.text);
    ctx.fillStyle = colour("background");
    ctx.fillRect(0, 0, width, height);
    ctx.font = fontAt(size);
    if (!wordless) lines.forEach((line, i) => {
      const y = start + (i + 0.5) * step;
      const long = ctx.measureText(line).width;
      const left = centred ? (width - long) / 2 : margin;
      const stroke = {
        from: left - size * 0.14,
        to: left + long + size * 0.14,
        seed: seed + i,
      };
      ctx.fillStyle = style.getPropertyValue(`--mark-${category?.value ?? "faith"}`);
      ctx.fill(new Path2D(strokePath({ ...stroke, y, height: Math.min(size * 0.98, step * 0.94) })));
    });
    ink = colour("foreground");
    quiet = colour("muted-foreground");
    logo = colour("primary");
  }

  ctx.textAlign = centred ? "center" : "left";
  ctx.font = fontAt(size);
  ctx.fillStyle = ink;
  if (background && INKS[design.ink].on === "dark") {
    ctx.shadowColor = "rgb(0 0 0 / 0.35)";
    ctx.shadowBlur = size * 0.35 * scale;
  }
  if (!wordless) lines.forEach((line, i) => ctx.fillText(line, x, baseline(i)));

  if (title) {
    ctx.font = `600 42px ${SMALL}`;
    ctx.fillText(title, x, start - 48, width - margin * 2);
  }

  const end = start + tall;
  const refer = (to: string, y: number, { size, drop }: typeof REFERENCE) => {
    ctx.font = smallAt(size);
    ctx.fillStyle = quiet;
    ctx.fillText(to, x, y + drop, width - margin * 2);
  };
  if (scripture) refer(scripture, end, REFERENCE);
  for (const part of parts) {
    ctx.font = smallAt(supporting.size);
    ctx.fillStyle = ink;
    part.lines.forEach((line, i) =>
      ctx.fillText(line, x, end + part.from + (i + 0.5) * supportStep + supporting.size * 0.33)
    );
    if (part.scripture) refer(part.scripture, end + part.to, reference);
  }
  ctx.fillStyle = quiet;

  const host = new URL(HOME).host;
  ctx.font = smallAt(ADDRESS);
  ctx.textAlign = "left";
  const long = ctx.measureText(host).width;
  const left = centred ? (width - long - ADDRESS * 1.8) / 2 : margin;
  ctx.fillText(host, left + ADDRESS * 1.8, foot - ADDRESS * 0.3);
  ctx.save();
  ctx.translate(left, foot - ADDRESS * 1.3);
  ctx.scale(ADDRESS * 0.03, ADDRESS * 0.03);
  ctx.translate(-7, -12);
  ctx.fillStyle = logo;
  ctx.fill(new Path2D(LOGO));
  ctx.restore();

  const words: Words = {
    lines,
    font,
    size,
    top: start,
    margin,
    align: design.align,
    colour: ink,
    on: background ? INKS[design.ink].on : undefined,
  };
  return { canvas, words };
};

/** The canvas as a file. Photographs are far smaller as JPEG. */
export const toFile = (canvas: HTMLCanvasElement, background: string) =>
  new Promise<File>((resolve, reject) => {
    const [type, extension] =
      background === "paper" ? ["image/png", "png"] : ["image/jpeg", "jpg"];
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], `practical-faith.${extension}`, { type: blob.type }))
          : reject(new Error("No image")),
      type,
      0.92
    );
  });
