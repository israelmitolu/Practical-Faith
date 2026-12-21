import { flushSync } from "react-dom";
import { prefersReducedMotion } from "./motion";

let named = 0;

/**
 * Makes a change to a list, and lets what's left in it move to its new place instead
 * of jumping there. `items` finds the list's items, before and after the change.
 * The change may run a frame later, so anything that depends on it belongs inside it.
 */
export const reflow = (items: () => Iterable<HTMLElement>, change: () => void) => {
  if (!document.startViewTransition || prefersReducedMotion()) {
    change();
    return;
  }

  const name = () => {
    for (const item of items()) {
      if (item.style.viewTransitionName) continue;
      item.style.viewTransitionName = `reflow-${++named}`;
      item.style.setProperty("view-transition-class", "reflow");
    }
  };

  name();
  const transition = document.startViewTransition(() => {
    flushSync(change);
    // Whatever came back gets a name too, so it fades in where it lands.
    name();
  });
  void transition.finished.finally(() => {
    for (const item of items()) {
      item.style.viewTransitionName = "";
      item.style.removeProperty("view-transition-class");
    }
  });
};
