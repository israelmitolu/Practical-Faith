import { useSyncExternalStore } from "react";
import { dayKey } from "@/lib/date";
import { skyAt } from "@/lib/garden/sky";

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
};

/**
 * The current day. An installed app can stay open for days, so this changes at
 * midnight, or when someone comes back to the app the next morning.
 */
export const useToday = () => useSyncExternalStore(subscribe, () => dayKey());

/** Morning, day, evening or night, as it is outside. */
export const usePhase = () => useSyncExternalStore(subscribe, () => skyAt().phase);
