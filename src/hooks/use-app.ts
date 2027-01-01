import { useOutletContext } from "react-router-dom";
import type { Profile } from "./use-profile";
import type { useUserConfessions } from "./use-user-confessions";
import type { UserConfession } from "@/lib/types";

export interface AppContext {
  own: ReturnType<typeof useUserConfessions>;
  profile: Profile;
  openProfile: () => void;
  /** Opens the editor, on something they wrote or on a clean page. */
  openWrite: (confession?: UserConfession) => void;
  /** `why` is what they were about to do, such as "Sign in to give a heart." */
  openSignIn: (why?: string) => void;
  /** Whether a daily reminder was added from this device. */
  hasReminder: boolean;
  openReminder: () => void;
  /** Opens the box for choosing a word for the year, or changing it. */
  openYearWord: () => void;
  /** Opens the box for telling us something. */
  openFeedback: () => void;
}

/** What the layout shares with every page. */
export const useApp = () => useOutletContext<AppContext>();
