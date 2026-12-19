import { useOutletContext } from "react-router-dom";
import type { Profile } from "./use-profile";
import type { useUserConfessions } from "./use-user-confessions";

export interface AppContext {
  own: ReturnType<typeof useUserConfessions>;
  profile: Profile;
  openProfile: () => void;
  openAdd: () => void;
  openSignIn: () => void;
  /** Whether a daily reminder was added from this device. */
  hasReminder: boolean;
  openReminder: () => void;
}

/** What the layout shares with every page. */
export const useApp = () => useOutletContext<AppContext>();
