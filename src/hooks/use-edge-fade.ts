import { useCallback, useEffect, useState } from "react";

/** How much of the edge fades, where there's more to scroll to. */
const FADE = "3rem";

/**
 * Fades the ends of a row that scrolls sideways, but only an end with more past it, so
 * it's clear there's more. Give the returned ref to the row, which needs `edge-fade`.
 * `also` is another ref the row is wanted in.
 */
export const useEdgeFade = <T extends HTMLElement>(also?: { current: T | null }) => {
  const [row, setRow] = useState<T | null>(null);
  const ref = useCallback(
    (element: T | null) => {
      if (also) also.current = element;
      setRow(element);
    },
    [also]
  );

  useEffect(() => {
    if (!row) return;
    const update = () => {
      const room = row.scrollWidth - row.clientWidth;
      // Right to left scrolls the other way.
      const along = Math.abs(row.scrollLeft);
      row.style.setProperty("--fade-start", along > 1 ? FADE : "0px");
      row.style.setProperty("--fade-end", room - along > 1 ? FADE : "0px");
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    const watch = new ResizeObserver(update);
    watch.observe(row);
    Array.from(row.children).forEach((child) => watch.observe(child));
    return () => {
      row.removeEventListener("scroll", update);
      watch.disconnect();
    };
  }, [row]);

  return ref;
};
