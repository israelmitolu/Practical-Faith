import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** What a day's circle looks like: full if it was confessed, and a ring if grace covered it. */
export const dayClass = (done: boolean, graced: boolean) =>
  done
    ? "bg-primary text-primary-foreground"
    : graced
      ? "ring-[1.5px] ring-inset ring-primary"
      : "";
