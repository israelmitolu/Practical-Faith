export interface Version {
  id: string;
  short: string;
  name: string;
  about: string;
  /** Where to find out more about it. */
  home: string;
  /** Its number at YouVersion, for one that comes from there. */
  youversion?: number;
}

/*
 * The versions of the Bible that come with the app. All are public domain. Each has a folder
 * in public/ named after its id. The first is the one people read until they choose another.
 */
export const VERSIONS = [
  {
    id: "kjv",
    short: "KJV",
    name: "King James Version",
    about: "The classic, in older English",
    home: "https://ebible.org/eng-kjv2006/",
  },
  {
    id: "bsb",
    short: "BSB",
    name: "Berean Standard Bible",
    about: "Clear, modern English",
    home: "https://berean.bible",
  },
  {
    id: "web",
    short: "WEB",
    name: "World English Bible",
    about: "Updated from the 1901 American Standard",
    home: "https://ebible.org/engwebp/",
  },
] as const satisfies Version[];

export type VersionId = (typeof VERSIONS)[number]["id"];

/*
 * Versions that belong to a publisher. YouVersion lends us their words a chapter at a time, and
 * only those whose licence we've accepted there. We mustn't keep a copy.
 */
const licensed = (youversion: number, short: string, name: string, about: string): Version => ({
  id: short.toLowerCase(),
  short,
  name,
  about,
  home: `https://www.bible.com/versions/${youversion}`,
  youversion,
});
export const LICENSED: Version[] = [
  licensed(111, "NIV", "New International Version", "Widely read, in modern English"),
  licensed(1588, "AMP", "Amplified Bible", "With extra words to bring out the meaning"),
  licensed(2692, "NASB", "New American Standard Bible", "Close to the original wording"),
  licensed(110, "NIrV", "New International Reader’s Version", "Short sentences and simple words"),
  licensed(1849, "TPT", "The Passion Translation", "Expressive, in everyday English"),
];

const all: Version[] = [...VERSIONS, ...LICENSED];

export const findVersion = (id: string): Version =>
  all.find((version) => version.id === id) ?? VERSIONS[0];

/** For matching the name of any version. */
export const ANY_VERSION = all.map(({ short }) => short).join("|");
const NAMED = new RegExp(` (?:${ANY_VERSION})$`);

/** Whether "John 3:16 KJV" says which version it's word for word from. */
export const namesVersion = (scripture: string) => NAMED.test(scripture);
