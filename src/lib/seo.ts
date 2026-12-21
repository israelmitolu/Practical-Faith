import { HOME } from "./home";
import { categories, confessions, getByMood, moodOptions } from "./data";
import type { BuiltInConfession, Category, Mood } from "./types";

/*
 * What search engines and link previews are told about each page anyone can find. The
 * app names its tabs from here too, because search engines read the title the app sets.
 * vite.config.ts writes each page out at build time, with its passages in the HTML.
 */

/** How each topic reads after "Bible verses". */
const topics: Record<Category, string> = {
  faith: "about faith",
  peace: "about peace",
  healing: "about healing",
  protection: "about God's protection",
  prosperity: "about prosperity",
  wisdom: "about wisdom",
  strength: "about strength",
  identity: "about who you are in Christ",
  daily: "for every day",
};

const feeling = (mood: Mood) =>
  moodOptions.find((m) => m.value === mood)!.label.toLowerCase();

export const moodTitle = (mood: Mood) => `Bible verses for when you feel ${feeling(mood)}`;
export const categoryTitle = (category: Category) => `Bible verses ${topics[category]}`;
export const exploreTitle = "Bible verses by feeling and topic";

const sayThem = "with confessions to say out loud. Free, and works offline.";

export interface Page {
  /** Where it lives, such as /explore/healing. */
  path: string;
  title: string;
  /** What a search result or link preview says under the title. */
  description: string;
  /** For the page as it's sent, before the app starts. */
  heading?: string;
  intro?: string;
  passages?: BuiltInConfession[];
}

const link = (path: string, label: string) => ({ path, label });

/** Every other feeling and topic, so each page leads to the rest. */
export const links = [
  ...moodOptions.map((m) =>
    link(`/explore/feeling/${m.value}`, `When you feel ${m.label.toLowerCase()}`)
  ),
  ...categories.map((c) => link(`/explore/${c.value}`, c.label)),
];

/** The pages to send search engines to. `verses` is the whole of verses.json. */
export const pages = (verses: BuiltInConfession[]): Page[] => [
  {
    path: "/explore",
    title: exploreTitle,
    description:
      "Find Bible verses for how you feel, from anxious to grateful, and on faith, healing, peace and more, " +
      sayThem,
    heading: "Explore",
    intro: "Bible verses for how you feel, and on what you're believing God for.",
  },
  ...moodOptions.map(({ value }) => {
    const passages = getByMood(value, verses);
    return {
      path: `/explore/feeling/${value}`,
      title: moodTitle(value),
      description: `${passages.length} Bible verses for when you feel ${feeling(value)}, ${sayThem}`,
      heading: `When you feel ${feeling(value)}`,
      intro: "Say these out loud. Every one is from scripture.",
      passages,
    };
  }),
  ...categories.map(({ value, label }) => {
    const passages = [...confessions, ...verses].filter((c) => c.category === value);
    return {
      path: `/explore/${value}`,
      title: categoryTitle(value),
      description: `${passages.length} Bible verses ${topics[value]}, ${sayThem}`,
      heading: label,
      intro: "Say these out loud. Every one is from scripture.",
      passages,
    };
  }),
  {
    path: "/privacy",
    title: "Privacy",
    description: "What Practical Faith keeps, where it keeps it, and how to delete it.",
  },
  {
    path: "/guidelines",
    title: "Guidelines",
    description: "What to post, and what not to, when you share a confession with everyone.",
  },
];

export const url = (path: string) => `${HOME}${path === "/" ? "/" : path}`;
