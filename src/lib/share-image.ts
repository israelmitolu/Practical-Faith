import { LOGO } from "@/components/Logo";
import { HOME } from "./address";
import { categoriesOf } from "./data";
import { fitText } from "./fit-text";
import { seedFrom, strokePath } from "./marker";
import { isBuiltIn, type Confession } from "./types";

/** The sizes people post: 4:5 for a feed or chat, 9:16 for a story or status. */
export const SHAPES = {
  post: { label: "Post", width: 1080, height: 1350, margin: 104, top: 104 },
  // Apps cover the top and bottom of a story with their own buttons.
  story: { label: "Story", width: 1080, height: 1920, margin: 104, top: 270 },
} as const;

export type Shape = keyof typeof SHAPES;

const WORDS = '"Gentium Book Plus"';
const SMALL = '"Figtree Variable"';
const LEADING = 1.34;

/** Draws a confession as it looks once it's marked, in the theme on screen. */
export const drawShareImage = async (confession: Confession, shape: Shape) => {
  const { width, height, margin, top } = SHAPES[shape];
  // A canvas doesn't wait for fonts, or fetch the letters a name like Ọláṣadé needs.
  await Promise.all([
    document.fonts.load(`40px ${WORDS}`, `${confession.text}…`),
    document.fonts.load(`40px ${SMALL}`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const style = getComputedStyle(document.documentElement);
  const colour = (name: string) => `rgb(${style.getPropertyValue(`--${name}`).trim()})`;
  const [category] = categoriesOf(confession);

  ctx.fillStyle = colour("background");
  ctx.fillRect(0, 0, width, height);

  const scripture = isBuiltIn(confession) ? confession.scripture : "";
  const foot = 56;
  const space = height - top * 2 - foot - 90 - (scripture ? 84 : 0);
  const { size, lines } = fitText({
    text: confession.text,
    width: width - margin * 2,
    height: space,
    max: 108,
    min: 34,
    leading: LEADING,
    measure: (text, at) => {
      ctx.font = `${at}px ${WORDS}`;
      return ctx.measureText(text).width;
    },
  });

  const step = size * LEADING;
  const start = top + (space - lines.length * step) / 2;
  const seed = seedFrom(confession.text);
  ctx.font = `${size}px ${WORDS}`;
  lines.forEach((line, i) => {
    const y = start + (i + 0.5) * step;
    const stroke = {
      from: margin - size * 0.14,
      to: margin + ctx.measureText(line).width + size * 0.14,
      seed: seed + i,
    };
    ctx.fillStyle = style.getPropertyValue(`--mark-${category?.value ?? "faith"}`);
    ctx.fill(new Path2D(strokePath({ ...stroke, y, height: size * 0.98 })));
    ctx.fillStyle = "rgb(0 0 0 / 0.04)";
    ctx.fill(
      new Path2D(
        strokePath({
          ...stroke,
          to: stroke.to - size * 0.44,
          y: y + size * 0.06,
          height: size * 0.26,
          seed: stroke.seed + 40,
        })
      )
    );
  });
  ctx.fillStyle = colour("foreground");
  lines.forEach((line, i) => ctx.fillText(line, margin, start + (i + 0.5) * step + size * 0.29));

  ctx.font = `38px ${SMALL}`;
  ctx.fillStyle = colour("muted-foreground");
  if (scripture) ctx.fillText(scripture, margin, start + lines.length * step + 70);

  const base = height - top;
  ctx.fillText(new URL(HOME).host, margin + 74, base - 10);
  ctx.translate(margin, base - 46);
  ctx.scale(1.12, 1.12);
  ctx.translate(-7, -12);
  ctx.fillStyle = colour("primary");
  ctx.fill(new Path2D(LOGO));

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/png")
  );
};
