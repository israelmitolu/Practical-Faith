import { useEffect, useState } from "react";

/** Small movements, such as a resting thumb, don't count as scrolling. */
const ENOUGH = 8;
/** Until here, what fills the screen at the top is still behind the bar at the bottom. */
const NEAR = 40;

/** This close to the end, the bar at the bottom is over the last of the page. */
const LAST = 84;

/** Whether the page has left the top, how near it is to either end, and which way it last moved. */
export const useScrollState = () => {
  const [state, setState] = useState({ scrolled: false, near: true, ending: false, down: false });

  useEffect(() => {
    let last = scrollY;
    const update = () => {
      // Pulling past either end on an iPhone bounces, which isn't scrolling either.
      const end = document.documentElement.scrollHeight - innerHeight;
      const y = Math.min(Math.max(0, scrollY), end);
      const scrolled = y > ENOUGH;
      const moved = Math.abs(y - last) > ENOUGH;
      const down = moved ? y > last : undefined;
      if (moved) last = y;
      setState((now) => {
        const next = { scrolled, near: y <= NEAR, ending: y >= end - LAST, down: scrolled && (down ?? now.down) };
        return next.scrolled === now.scrolled && next.near === now.near && next.ending === now.ending && next.down === now.down
          ? now
          : next;
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  return state;
};
