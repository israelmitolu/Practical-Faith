import type { CSSProperties } from "react";
import type { Category } from "./types";

/*
 * For someone who has chosen doodles in Settings. Circles that don't quite close, drawn from a
 * seed so that the same thing always looks the same, and a felt pen for each topic.
 */

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** Smooth wandering between -1 and 1. */
const wander = (t: number, seed: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const ease = f * f * (3 - 2 * f);
  return hash(i + seed * 57) * (1 - ease) + hash(i + 1 + seed * 57) * ease;
};

const round = (n: number) => Math.round(n * 10) / 10;
const STEPS = 22;

/** A loop drawn in one go: it wobbles, and runs past where it started. */
export const loopPath = (cx: number, cy: number, radius: number, seed: number, wobble = 0.07) => {
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const angle = -2 + t * 1.06 * Math.PI * 2;
    const r = radius * (1 + wander(t * 5, seed) * wobble + (t - 0.5) * wobble);
    return [round(cx + Math.cos(angle) * r * 1.03), round(cy + Math.sin(angle) * r)];
  });
  const curves = points.slice(1, -1).map(([x, y], i) => {
    const [nx, ny] = points[i + 2];
    return `Q${x} ${y} ${round((x + nx) / 2)} ${round((y + ny) / 2)}`;
  });
  return `M${points[0].join(" ")}${curves.join("")}L${points[STEPS].join(" ")}`;
};

/** A felt pen for each topic, on white and on black. */
const MARKS: Record<Category, readonly [light: string, dark: string]> = {
  faith: ["#ffdd57", "#6b5600"],
  peace: ["#a9dbf7", "#17506e"],
  healing: ["#a8e3a1", "#245c2b"],
  protection: ["#b9c4ff", "#3a4690"],
  prosperity: ["#ffc278", "#75460f"],
  wisdom: ["#ddbdf5", "#5c3a7d"],
  strength: ["#ffafa0", "#853428"],
  identity: ["#ffb3d4", "#7d2c55"],
  daily: ["#93e3d5", "#0a6b6e"],
};

/** Gives anything with the class `doodle` its --mark. See index.css. */
export const markOf = (category: Category) =>
  ({ "--on-light": MARKS[category][0], "--on-dark": MARKS[category][1] }) as CSSProperties;
