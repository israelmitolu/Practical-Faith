import { createAvatar } from "@dicebear/core";
import * as micah from "@dicebear/micah";

export const randomSeed = () => Math.random().toString(36).slice(2, 10);

/** The same seed always draws the same face. */
export const avatarSvg = (seed: string): string =>
  createAvatar(micah, {
    seed,
    eyebrows: ["up"],
    hair: ["pixie", "mrClean", "full", "fonze", "dannyPhantom"],
    hairColor: [
      "000000",
      "77311d",
      "ac6651",
      "f4d150",
      "f9c9b6",
      "ffeba4",
      "ffffff",
      "fc909f",
    ],
    mouth: ["laughing", "pucker", "smile", "smirk"],
  }).toString();
