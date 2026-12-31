import type { Rgb } from "./contrast";
import { pictures } from "./pictures";
import { specialDay } from "../special-days";

/* What can be chosen about a picture, and what's chosen for someone to begin with. */

/** The sizes people post: 4:5 for a feed or chat, 9:16 for a story or status. */
export const SHAPES = {
  post: { label: "Post", width: 1080, height: 1350, margin: 104, top: 112 },
  // Apps cover the top and bottom of a story with their own buttons.
  story: { label: "Story", width: 1080, height: 1920, margin: 104, top: 270 },
} as const;

export interface Font {
  label: string;
  /** As the canvas takes it, without a size. */
  style: string;
  family: string;
  /** The largest it gets, since some letters are much bigger than others. */
  max: number;
  leading: number;
  /** From the middle of a line down to where letters stand, as a share of the size. */
  drop: number;
  capitals?: boolean;
}

export const FONTS = {
  gentium: { label: "Gentium", style: "", family: "Gentium Book Plus", max: 104, leading: 1.34, drop: 0.29 },
  playfair: { label: "Playfair", style: "700", family: "Playfair Display", max: 100, leading: 1.28, drop: 0.28 },
  cormorant: { label: "Cormorant", style: "italic 600", family: "Cormorant Garamond", max: 120, leading: 1.14, drop: 0.24 },
  anton: { label: "Anton", style: "", family: "Anton", max: 124, leading: 1.24, drop: 0.4, capitals: true },
  josefin: { label: "Josefin", style: "", family: "Josefin Sans", max: 94, leading: 1.32, drop: 0.28 },
  dancing: { label: "Dancing", style: "600", family: "Dancing Script", max: 118, leading: 1.24, drop: 0.26 },
  hand: { label: "Handwriting", style: "", family: "Mynerve", max: 96, leading: 1.36, drop: 0.28 },
  figtree: { label: "Figtree", style: "700", family: "Figtree Variable", max: 92, leading: 1.24, drop: 0.33 },
} satisfies Record<string, Font>;

export const INKS = {
  white: { label: "White", rgb: [255, 255, 255], on: "dark" },
  butter: { label: "Yellow", rgb: [255, 227, 138], on: "dark" },
  blush: { label: "Pink", rgb: [255, 205, 216], on: "dark" },
  ink: { label: "Dark", rgb: [22, 36, 31], on: "light" },
} satisfies Record<string, { label: string; rgb: Rgb; on: "dark" | "light" }>;

export type Shape = keyof typeof SHAPES;
export type FontId = keyof typeof FONTS;
export type InkId = keyof typeof INKS;
export type Align = "left" | "center";
export type Place = "top" | "middle" | "bottom";

export interface Design {
  /** A picture's id, "paper" for marker on paper, or "own" for their own photo. */
  background: string;
  font: FontId;
  ink: InkId;
  align: Align;
  place: Place;
  /** A share of the largest the words could be. */
  size: number;
}

export const SIZE = { min: 0.5, max: 1, usual: 0.82 };

const ORDER: FontId[] = [
  "playfair",
  "josefin",
  "cormorant",
  "anton",
  "gentium",
  "dancing",
  "figtree",
  "hand",
];
/** What stands in for a thin font on a busy picture. */
const STURDIER: Partial<Record<FontId, FontId>> = {
  cormorant: "playfair",
  dancing: "playfair",
  hand: "anton",
};
const LEFT: FontId[] = ["anton", "figtree", "gentium"];

/**
 * A picture with words set to suit it. The next number always has another picture and
 * another font, and the pairs change each time round.
 */
export const designFor = (number: number): Design => {
  const { id, ink, place, busy } = pictures[number % pictures.length];
  const round = Math.floor(number / pictures.length);
  const usual = ORDER[(number + round * 3) % ORDER.length];
  const font = (busy && STURDIER[usual]) || usual;
  return {
    background: id,
    font,
    ink,
    place,
    align: LEFT.includes(font) ? "left" : "center",
    size: SIZE.usual,
  };
};

/** The days since 1970 in the reader's own time zone. */
export const dayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** The design for a day: the next one round, on the day's own picture if it has one. */
export const designOn = (date: Date): Design => {
  const usual = designFor(dayNumber(date));
  const own = specialDay(date)?.picture;
  const picture = pictures.find((p) => p.id === own);
  if (!picture) return usual;
  return { ...usual, background: picture.id, ink: picture.ink, place: picture.place };
};
