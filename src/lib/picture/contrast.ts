/* Keeps words readable on any picture, including one from someone's own phone. */

export type Rgb = [number, number, number];

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
export const luminance = ([r, g, b]: Rgb) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

export const contrast = (a: Rgb, b: Rgb) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};

export const mix = (from: Rgb, to: Rgb, amount: number) =>
  from.map((c, i) => c + (to[i] - c) * amount) as Rgb;

/** The words are large, and people read these at arm's length. */
export const ENOUGH = 4;

/**
 * What to lay over a picture behind the words: its own colour, nearly black or nearly
 * white, so that a sunset stays warm and doesn't turn grey.
 */
export const shadeOf = (pixels: Rgb[], on: "dark" | "light"): Rgb => {
  const average = [0, 1, 2].map(
    (i) => pixels.reduce((sum, pixel) => sum + pixel[i], 0) / (pixels.length || 1)
  ) as Rgb;
  return on === "dark" ? mix(average, [0, 0, 0], 0.86) : mix(average, [255, 255, 255], 0.86);
};

/**
 * How strongly to lay `shade` over some pixels so that `ink` can be read on them.
 * Ignores the most awkward twentieth, which are sparkles and specks.
 */
export const shadeNeeded = (pixels: Rgb[], ink: Rgb, shade: Rgb) => {
  if (pixels.length === 0) return 0;
  const byContrast = pixels
    .map((pixel) => ({ pixel, contrast: contrast(pixel, ink) }))
    .sort((a, b) => a.contrast - b.contrast);
  const { pixel } = byContrast[Math.floor(pixels.length * 0.05)];
  for (let amount = 0; amount < 0.9; amount += 0.02) {
    if (contrast(mix(pixel, shade, amount), ink) >= ENOUGH) return amount;
  }
  return 0.9;
};
