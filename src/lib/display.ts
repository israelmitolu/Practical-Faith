import { useSyncExternalStore } from "react";
import { readSetting, writeSetting } from "./storage";

/*
 * How the whole app looks to someone: its letters and their size. Chosen in Settings, and kept
 * on the device, since a phone and a computer want different things. index.html sets both
 * before the first paint, from the same two keys.
 */

export const APP_FONTS = [
  { id: "", label: "Practical Faith", about: "Made for this app" },
  { id: "system", label: "Your device’s", about: "What your phone or computer uses" },
  { id: "clear", label: "Atkinson Hyperlegible", about: "Letters that are hard to mix up, for low vision" },
  { id: "wide", label: "Lexend", about: "Wider and more open" },
  { id: "dyslexic", label: "OpenDyslexic", about: "Heavier at the foot, for dyslexia" },
] as const;

/** A share of the usual size. Everything grows with it, since sizes are in rem. */
export const TEXT_SIZES = [0.9, 1, 1.1, 1.2, 1.3, 1.45] as const;
const USUAL = 1;

export type AppFont = (typeof APP_FONTS)[number]["id"];

export interface Display {
  font: AppFont;
  size: number;
}

const read = (): Display => {
  const size = Number(readSetting("textSize"));
  return {
    font: APP_FONTS.find(({ id }) => id === readSetting("font"))?.id ?? "",
    size: (TEXT_SIZES as readonly number[]).includes(size) ? size : USUAL,
  };
};

const show = ({ font, size }: Display) => {
  const { dataset, style } = document.documentElement;
  if (font) dataset.font = font;
  else delete dataset.font;
  if (size === USUAL) style.removeProperty("--text-size");
  else style.setProperty("--text-size", String(size));
};

let display: Display | undefined;
const listeners = new Set<() => void>();

const get = () => (display ??= read());

export const setDisplay = (change: Partial<Display>) => {
  display = { ...get(), ...change };
  writeSetting("font", display.font);
  writeSetting("textSize", display.size === USUAL ? "" : String(display.size));
  show(display);
  listeners.forEach((listener) => listener());
};

export const useDisplay = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  }, get);

/*
 * How a page of the Bible is set, chosen from the Aa button in the reader.
 */

export const PAGE_SIZES = [0.85, 0.925, 1, 1.1, 1.2, 1.35, 1.5] as const;
export const LEADINGS = [
  { id: 1.55, label: "Tight" },
  { id: 1.75, label: "Normal" },
  { id: 2.05, label: "Loose" },
] as const;

export interface PageStyle {
  size: number;
  leading: number;
  /** In the app's own font instead of a serif. */
  sans: boolean;
  /** Each verse on a line of its own. */
  listed: boolean;
  /** Headings and footnotes, which aren't scripture. */
  extras: boolean;
}

const USUAL_PAGE: PageStyle = { size: 1, leading: 1.75, sans: false, listed: false, extras: true };

export const readPageStyle = (): PageStyle => {
  try {
    const saved = JSON.parse(readSetting("page") || "{}") as Partial<PageStyle>;
    const flag = (key: "sans" | "listed" | "extras") =>
      typeof saved[key] === "boolean" ? saved[key] : USUAL_PAGE[key];
    return {
      size: (PAGE_SIZES as readonly number[]).includes(saved.size ?? 0) ? saved.size! : 1,
      leading: LEADINGS.find(({ id }) => id === saved.leading)?.id ?? USUAL_PAGE.leading,
      sans: flag("sans"),
      listed: flag("listed"),
      extras: flag("extras"),
    };
  } catch {
    return USUAL_PAGE;
  }
};

export const writePageStyle = (style: PageStyle) => writeSetting("page", JSON.stringify(style));
