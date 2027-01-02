import type { Category } from "@/lib/types";
import { pictureUrl } from "./pictures";

/** The picture each topic has on Explore, and at the top of its page. */
const TOPICS: Record<Category, string> = {
  faith: "gold-lake",
  peace: "ripples",
  healing: "water-lilies",
  protection: "deep-forest",
  prosperity: "autumn-day",
  wisdom: "night-cliffs",
  strength: "evergreens",
  identity: "pink-rose",
  daily: "twilight",
};

export const topicPicture = (category: Category, width: number) =>
  pictureUrl(TOPICS[category], width);
