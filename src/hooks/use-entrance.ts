import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { prefersReducedMotion } from "@/lib/motion";
import { turnOf, type Turn } from "@/lib/turn";

const FROM: Record<Turn, Keyframe> = {
  left: { translate: "-36px 0" },
  right: { translate: "36px 0" },
  up: { translate: "0 22px" },
  back: { scale: "0.985" },
};

const isExplore = (path: string) => /^\/explore(\/|$)/.test(path);

/**
 * Brings each page in from where it is: the next tab from the right, a page further in from
 * below. Going back with the browser only fades, since phones slide that themselves, and so
 * does a page opened at a verse, which has somewhere to scroll to.
 */
export const useEntrance = <T extends HTMLElement>() => {
  const page = useRef<T>(null);
  const { pathname, search } = useLocation();
  const type = useNavigationType();
  const before = useRef(pathname);

  useLayoutEffect(() => {
    const from = before.current;
    before.current = pathname;
    if (from === pathname || !page.current || prefersReducedMotion()) return;
    // A topic's picture grows into its page by itself. See CategoryLinks.
    if ("startViewTransition" in document && isExplore(from) && isExplore(pathname)) return;
    const still = type === "POP" || search.includes("v=");
    const arriving = page.current.animate(
      [{ opacity: 0, ...(still ? {} : FROM[turnOf(from, pathname)]) }, { opacity: 1 }],
      { duration: still ? 180 : 420, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" }
    );
    return () => arriving.cancel();
    // Only a new address is a new page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return page;
};
