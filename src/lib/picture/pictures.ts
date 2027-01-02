import type { InkId, Place } from "./design";

/*
 * Every picture is in the public domain (CC0), since this repository is public.
 * docs/PICTURES.md says where each came from and how to add one. The order is the order
 * they come round in, so neighbours should look nothing alike.
 */

export interface Picture {
  id: string;
  title: string;
  by: string;
  /** What suits it: the colour of the words, and where they leave the best part showing. */
  ink: InkId;
  place: Place;
  /**
   * How much black goes over it on the home page, where small white words have to be read on
   * all but the brightest twentieth of it, at 4.5 to 1.
   */
  shade: number;
  /** Too much going on for thin letters. */
  busy?: boolean;
  /**
   * Its colours, for what's behind it on the home page: how strong and what hue, as OKLCH has
   * them, from its top, upper right, left, lower right and foot. How light they are is up to
   * the theme, so that words can always be read on them.
   */
  glow: readonly (readonly [chroma: number, hue: number])[];
}

export const pictures: Picture[] = [
  { id: "gold-lake", title: "Mountain reflection", by: "Johannes Plenio", ink: "white", place: "bottom", shade: 0.29, glow: [[0.06, 54], [0.04, 36], [0.016, 18], [0.021, 231], [0.035, 185]] },
  { id: "pink-cloud", title: "The Pink Cloud, 1896", by: "Henri-Edmond Cross", ink: "white", place: "middle", busy: true, shade: 0.37, glow: [[0.016, 83], [0.041, 29], [0.027, 341], [0.03, 353], [0.04, 224]] },
  { id: "blue-lake", title: "Blue lake", by: "Brigitta Schneiter", ink: "white", place: "bottom", shade: 0.32, glow: [[0.053, 243], [0.049, 246], [0.049, 248], [0.046, 243], [0.054, 243]] },
  { id: "pink-rose", title: "Pink rose", by: "Alisa Olaivar", ink: "white", place: "bottom", shade: 0.42, glow: [[0.028, 30], [0.039, 30], [0.029, 39], [0.034, 66], [0.023, 107]] },
  { id: "shooting-star", title: "Shooting star", by: "Kristopher Roller", ink: "white", place: "middle", shade: 0.18, glow: [[0.028, 330], [0.059, 341], [0.062, 295], [0.062, 341], [0.04, 245]] },
  { id: "road-to-the-sea", title: "The Old Road to the Sea, 1893", by: "William Merritt Chase", ink: "ink", place: "bottom", shade: 0.42, glow: [[0.016, 185], [0.019, 177], [0.03, 107], [0.051, 98], [0.058, 105]] },
  { id: "deep-forest", title: "Forest and lake", by: "Igor Ovsyannykov", ink: "butter", place: "middle", shade: 0.18, glow: [[0.016, 198], [0.018, 212], [0.016, 198], [0.021, 215], [0.024, 203]] },
  { id: "blossom", title: "Blossom", by: "te chan", ink: "white", place: "middle", busy: true, shade: 0.39, glow: [[0.027, 79], [0.028, 81], [0.025, 221], [0.017, 92], [0.016, 147]] },
  { id: "twilight", title: "Twilight in the Wilderness, 1860", by: "Frederic Edwin Church", ink: "white", place: "top", shade: 0.34, glow: [[0.05, 34], [0.05, 40], [0.062, 47], [0.062, 88], [0.041, 49]] },
  { id: "snow-dunes", title: "Snow", by: "Ant Rozetsky", ink: "ink", place: "middle", shade: 0.42, glow: [[0.046, 252], [0.053, 249], [0.062, 249], [0.062, 247], [0.037, 260]] },
  { id: "turquoise", title: "Seton Lake", by: "Robert Katzki", ink: "white", place: "bottom", busy: true, shade: 0.36, glow: [[0.016, 277], [0.016, 166], [0.031, 205], [0.017, 112], [0.062, 209]] },
  { id: "autumn-day", title: "Sunny Autumn Day, 1892", by: "George Inness", ink: "butter", place: "bottom", shade: 0.28, glow: [[0.062, 82], [0.062, 89], [0.06, 87], [0.05, 96], [0.044, 107]] },
  { id: "ripples", title: "Icelandic lake", by: "Garrett Sears", ink: "white", place: "top", shade: 0.47, glow: [[0.062, 268], [0.057, 266], [0.028, 279], [0.034, 3], [0.024, 305]] },
  { id: "water-lilies", title: "Water Lilies, 1915–26", by: "Claude Monet", ink: "white", place: "middle", shade: 0.24, glow: [[0.025, 307], [0.022, 296], [0.016, 276], [0.035, 134], [0.044, 129]] },
  { id: "mist", title: "Lake Oeschinen", by: "Kimon Maritz", ink: "white", place: "bottom", shade: 0.52, glow: [[0.016, 261], [0.016, 262], [0.021, 249], [0.022, 237], [0.016, 244]] },
  { id: "roses", title: "Roses in a Vase, 1890", by: "Pierre-Auguste Renoir", ink: "white", place: "middle", busy: true, shade: 0.18, glow: [[0.06, 55], [0.051, 55], [0.044, 70], [0.028, 113], [0.037, 119]] },
  { id: "night-cliffs", title: "Yosemite under stars", by: "Jordan McQueen", ink: "white", place: "top", shade: 0.18, glow: [[0.062, 262], [0.062, 262], [0.062, 261], [0.062, 264], [0.026, 285]] },
  { id: "snow-pines", title: "Mountain under snow", by: "Maximilian Wachter", ink: "ink", place: "top", busy: true, shade: 0.42, glow: [[0.025, 343], [0.026, 13], [0.033, 32], [0.035, 44], [0.037, 42]] },
  { id: "low-tide", title: "Low Tide at Pourville, 1882", by: "Claude Monet", ink: "white", place: "top", shade: 0.25, glow: [[0.055, 227], [0.042, 220], [0.016, 142], [0.024, 118], [0.027, 214]] },
  { id: "evergreens", title: "Mountain and evergreens", by: "Gabriel Santiago", ink: "white", place: "bottom", shade: 0.51, glow: [[0.016, 89], [0.025, 116], [0.037, 129], [0.034, 123], [0.018, 102]] },
  { id: "vase", title: "Vase of Flowers, 1905", by: "Odilon Redon", ink: "white", place: "top", busy: true, shade: 0.21, glow: [[0.062, 60], [0.062, 69], [0.062, 83], [0.062, 58], [0.049, 64]] },
  { id: "sky-lake", title: "Clouds in a mountain lake", by: "Ales Krivec", ink: "white", place: "bottom", shade: 0.52, glow: [[0.023, 273], [0.03, 265], [0.045, 267], [0.02, 288], [0.023, 4]] },
  { id: "vale-of-kashmir", title: "Vale of Kashmir, 1867", by: "Robert S. Duncanson", ink: "ink", place: "top", shade: 0.4, glow: [[0.018, 130], [0.016, 141], [0.025, 77], [0.043, 71], [0.025, 77]] },
  { id: "antibes", title: "Gardener's House at Antibes, 1888", by: "Claude Monet", ink: "white", place: "top", busy: true, shade: 0.33, glow: [[0.019, 238], [0.027, 250], [0.016, 132], [0.046, 57], [0.035, 52]] },
];

export const findPicture = (id: string) => pictures.find((picture) => picture.id === id);

/** A picture's colours at a lightness from 0 to 1, or `var(--glow)` for the theme's own. */
const coloursOf = (id: string, light: number | string) =>
  (findPicture(id) ?? pictures[0]).glow.map(([chroma, hue]) => `oklch(${light} ${chroma} ${hue})`);

/** The colours of a picture, run into each other as if it were far out of focus. */
export const glowOf = (id: string) => {
  const [top, right, left, low, foot] = coloursOf(id, "var(--glow)");
  return [
    `radial-gradient(75% 42% at 100% 24%, ${right}, transparent)`,
    `radial-gradient(75% 42% at 0% 48%, ${left}, transparent)`,
    `radial-gradient(85% 42% at 100% 70%, ${low}, transparent)`,
    `linear-gradient(${top}, ${foot})`,
  ].join();
};

/** The one colour at the top of it. */
export const glowTop = (id: string, light: number) => coloursOf(id, light)[0];

const files = import.meta.glob<string>("@/assets/pictures/*.webp", {
  eager: true,
  import: "default",
  // Otherwise the smallest thumbnails end up inside the code, which everyone downloads.
  query: "?url&no-inline",
});

/** The smaller copies of each picture and how wide they are, narrowest first. */
const COPIES = [
  { suffix: ".thumb", width: 216 },
  { suffix: ".small", width: 450 },
];

/** The address of a picture at least this wide. Undefined if it isn't one of ours. */
export const pictureUrl = (id: string, width: number): string | undefined =>
  files[
    `/src/assets/pictures/${id}${COPIES.find((copy) => width <= copy.width)?.suffix ?? ""}.webp`
  ];
