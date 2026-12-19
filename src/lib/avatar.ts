import { createAvatar } from "@dicebear/core";
import * as micah from "@dicebear/micah";

/*
 * An avatar is saved as text: a seed that a face is drawn from, or someone's own photo
 * as a data address.
 */

/** Other people's avatars come from the account, so only exactly this is ever shown. */
export const isPhoto = (avatar: string) =>
  /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(avatar);

/** Marks seeds made since there were more faces. Older ones keep the face they had. */
const NEWER = "2:";

export const randomSeed = () => NEWER + Math.random().toString(36).slice(2, 10);

const FIRST_FACES = {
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
} satisfies micah.Options;

const FACES = {
  eyebrows: ["up", "eyelashesUp"],
  hair: ["pixie", "mrClean", "full", "fonze", "dannyPhantom", "dougFunny", "mrT", "turban"],
  hairColor: ["000000", "000000", "77311d", "ac6651", "f4d150", "6bd9e9", "fc909f"],
  mouth: ["laughing", "pucker", "smile", "smirk"],
  facialHairProbability: 18,
  // The highlighters.
  backgroundColor: [
    "ffdd57",
    "a9dbf7",
    "a8e3a1",
    "b9c4ff",
    "ffc278",
    "ddbdf5",
    "ffafa0",
    "ffb3d4",
    "93e3d5",
  ],
} satisfies micah.Options & { backgroundColor: string[] };

/** The same seed always draws the same face. */
export const avatarSvg = (seed: string): string =>
  createAvatar(micah, {
    seed,
    ...(seed.startsWith(NEWER) ? FACES : FIRST_FACES),
  }).toString();
