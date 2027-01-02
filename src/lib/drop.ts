/*
 * A drop of water coming away from the end of a bar. The end of the bar is half a circle and the
 * drop is a whole one, so to begin with it's simply the bar's own end. All of it is in pixels,
 * measured from the top left of the bar at its full width.
 */

/** Half the height of the bar, and of the drop. */
export const RADIUS = 30;
/** How far apart they come to rest, from middle to middle. */
export const APART = 68;
/** Going apart, the water between them gives out here. It's a little past where they rest. */
export const SNAP = 73;
/** Coming back, it reaches across from here. */
export const TOUCH = 64;

const round = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * The water between two circles `apart`, which draws in at the waist and is thinner the further
 * they are. Empty once there's none.
 */
export const neckPath = (x: number, apart: number, reach: number) => {
  if (apart <= 1 || apart >= reach) return "";
  const r = RADIUS;
  // Where the circles cross, as an angle from the line between them.
  const cross = apart < r * 2 ? Math.acos(apart / (r * 2)) : 0;
  // Until they part it's half way from there to the top, and then it runs out.
  const wide = 0.5 * clamp((reach - apart) / (reach - r * 1.5));
  const angle = cross + (Math.PI / 2 - cross) * wide;
  const [dx, dy] = [Math.cos(angle) * r, Math.sin(angle) * r];
  const [left, right] = [x + dx, x + apart - dx];
  if (right <= left) return "";
  // The curve leaves each circle the way the circle was going, and stops short of the middle.
  const pull = Math.min(r, (right - left) * 0.5, (dy * 0.75) / Math.cos(angle));
  const [px, py] = [Math.sin(angle) * pull, Math.cos(angle) * pull];
  const [a, b, c, d] = [left, left + px, right - px, right].map(round);
  const [top, topIn, lowIn, low] = [r - dy, r - dy + py, r + dy - py, r + dy].map(round);
  return `M${a} ${top}C${b} ${topIn} ${c} ${topIn} ${d} ${top}L${d} ${low}C${c} ${lowIn} ${b} ${lowIn} ${a} ${low}Z`;
};

/** A bar with round ends, this wide. */
export const barPath = (width: number) => {
  const [r, w] = [RADIUS, round(width)];
  return `M${r} 0H${round(w - r)}A${r} ${r} 0 0 1 ${round(w - r)} ${r * 2}H${r}A${r} ${r} 0 0 1 ${r} 0Z`;
};

/** The drop, around its middle. `wobble` is how much wider it is than tall, as a share. */
export const dropPath = (x: number, wobble: number) => {
  const [rx, ry] = [round(RADIUS * (1 + wobble)), round(RADIUS * (1 - wobble))];
  return `M${round(x - rx)} ${RADIUS}A${rx} ${ry} 0 0 1 ${round(x + rx)} ${RADIUS}A${rx} ${ry} 0 0 1 ${round(x - rx)} ${RADIUS}Z`;
};
