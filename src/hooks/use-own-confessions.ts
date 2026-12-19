import { useOutletContext } from "react-router-dom";
import type { useUserConfessions } from "./use-user-confessions";

export type OwnConfessions = ReturnType<typeof useUserConfessions>;

/** The person's own confessions, shared by every page through the layout. */
export const useOwnConfessions = () => useOutletContext<OwnConfessions>();
