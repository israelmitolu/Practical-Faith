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
}

export const pictures: Picture[] = [
  { id: "gold-lake", title: "Mountain reflection", by: "Johannes Plenio", ink: "white", place: "bottom", shade: 0.29 },
  { id: "pink-cloud", title: "The Pink Cloud, 1896", by: "Henri-Edmond Cross", ink: "white", place: "middle", busy: true, shade: 0.37 },
  { id: "blue-lake", title: "Blue lake", by: "Brigitta Schneiter", ink: "white", place: "bottom", shade: 0.32 },
  { id: "pink-rose", title: "Pink rose", by: "Alisa Olaivar", ink: "white", place: "bottom", shade: 0.42 },
  { id: "shooting-star", title: "Shooting star", by: "Kristopher Roller", ink: "white", place: "middle", shade: 0.18 },
  { id: "road-to-the-sea", title: "The Old Road to the Sea, 1893", by: "William Merritt Chase", ink: "ink", place: "bottom", shade: 0.42 },
  { id: "deep-forest", title: "Forest and lake", by: "Igor Ovsyannykov", ink: "butter", place: "middle", shade: 0.18 },
  { id: "blossom", title: "Blossom", by: "te chan", ink: "white", place: "middle", busy: true, shade: 0.39 },
  { id: "twilight", title: "Twilight in the Wilderness, 1860", by: "Frederic Edwin Church", ink: "white", place: "top", shade: 0.34 },
  { id: "snow-dunes", title: "Snow", by: "Ant Rozetsky", ink: "ink", place: "middle", shade: 0.42 },
  { id: "turquoise", title: "Seton Lake", by: "Robert Katzki", ink: "white", place: "bottom", busy: true, shade: 0.36 },
  { id: "autumn-day", title: "Sunny Autumn Day, 1892", by: "George Inness", ink: "butter", place: "bottom", shade: 0.28 },
  { id: "ripples", title: "Icelandic lake", by: "Garrett Sears", ink: "white", place: "top", shade: 0.47 },
  { id: "water-lilies", title: "Water Lilies, 1915–26", by: "Claude Monet", ink: "white", place: "middle", shade: 0.24 },
  { id: "mist", title: "Lake Oeschinen", by: "Kimon Maritz", ink: "white", place: "bottom", shade: 0.52 },
  { id: "roses", title: "Roses in a Vase, 1890", by: "Pierre-Auguste Renoir", ink: "white", place: "middle", busy: true, shade: 0.18 },
  { id: "night-cliffs", title: "Yosemite under stars", by: "Jordan McQueen", ink: "white", place: "top", shade: 0.18 },
  { id: "snow-pines", title: "Mountain under snow", by: "Maximilian Wachter", ink: "ink", place: "top", busy: true, shade: 0.42 },
  { id: "low-tide", title: "Low Tide at Pourville, 1882", by: "Claude Monet", ink: "white", place: "top", shade: 0.25 },
  { id: "evergreens", title: "Mountain and evergreens", by: "Gabriel Santiago", ink: "white", place: "bottom", shade: 0.51 },
  { id: "vase", title: "Vase of Flowers, 1905", by: "Odilon Redon", ink: "white", place: "top", busy: true, shade: 0.21 },
  { id: "sky-lake", title: "Clouds in a mountain lake", by: "Ales Krivec", ink: "white", place: "bottom", shade: 0.52 },
  { id: "vale-of-kashmir", title: "Vale of Kashmir, 1867", by: "Robert S. Duncanson", ink: "ink", place: "top", shade: 0.4 },
  { id: "antibes", title: "Gardener's House at Antibes, 1888", by: "Claude Monet", ink: "white", place: "top", busy: true, shade: 0.33 },
];

export const findPicture = (id: string) => pictures.find((picture) => picture.id === id);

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
