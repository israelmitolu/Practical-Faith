import { useSyncExternalStore } from "react";
import { readSetting, writeSetting } from "./storage";

/*
 * How the whole app looks to someone: its letters, their size, and whether it's drawn on by
 * hand. Chosen in Settings, and kept on the device, since a phone and a computer want different
 * things. index.html sets them all before the first paint, from the same keys.
 */

export const APP_FONTS = [
  { id: "", label: "Practical Faith", about: "Made for this app" },
  { id: "system", label: "Your device’s", about: "What your phone or computer uses" },
  { id: "clear", label: "Atkinson Hyperlegible", about: "Letters that are hard to mix up, for low vision" },
  { id: "wide", label: "Lexend", about: "Wider and more open" },
  { id: "dyslexic", label: "OpenDyslexic", about: "Heavier at the foot, for dyslexia" },
] as const;

/** A share of the usual size. Everything grows with it, since sizes are in rem. */
export const TEXT_RANGE = [0.75, 1.5] as const;
const USUAL = 1;

/** What was saved, if it's a size at all, brought inside the range. */
export const sizeIn = ([min, max]: readonly [number, number], saved: unknown) => {
  const size = Number(saved);
  return size > 0 ? Math.min(max, Math.max(min, Math.round(size * 20) / 20)) : USUAL;
};

export type AppFont = (typeof APP_FONTS)[number]["id"];

export interface Display {
  font: AppFont;
  size: number;
  /** Headings in handwriting, and faces and days drawn with a pen. */
  doodles: boolean;
}

const read = (): Display => ({
  font: APP_FONTS.find(({ id }) => id === readSetting("font"))?.id ?? "",
  size: sizeIn(TEXT_RANGE, readSetting("textSize")),
  doodles: readSetting("doodles") === "on",
});

const show = ({ font, size, doodles }: Display) => {
  const { dataset, style } = document.documentElement;
  if (font) dataset.font = font;
  else delete dataset.font;
  if (doodles) dataset.doodles = "on";
  else delete dataset.doodles;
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
  writeSetting("doodles", display.doodles ? "on" : "");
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

export const PAGE_RANGE = [0.6, 2] as const;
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
      size: sizeIn(PAGE_RANGE, saved.size),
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
