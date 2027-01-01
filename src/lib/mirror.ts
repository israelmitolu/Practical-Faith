/*
 * Safari can't bend what's behind a piece of glass, but it can bend what's in one. So there, a
 * bar of glass holds a copy of the page, kept exactly over the real one as it scrolls.
 */

/** A page with more on it than this isn't worth copying. Its glass is frosted instead. */
const MOST = 5000;
/** How long the page has to be quiet before it's copied again. */
const QUIET = 160;
/** As long as the glass or the page takes to move into place. */
const MOVING = 900;

const SCROLLS = "[class*='overflow-x-auto'], .strip";

/** Keeps a copy of `page` in `glass`. `onChange` hears whether there is one. Returns a way to stop. */
export const mirror = (glass: HTMLElement, page: HTMLElement, onChange: (on: boolean) => void) => {
  let copy: HTMLElement | null = null;
  let copies = new Map<Element, Element>();
  let timer = 0;
  let last = 0;

  const place = () => {
    if (!copy) return;
    const from = page.getBoundingClientRect();
    const to = glass.getBoundingClientRect();
    copy.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  };

  /** Stays over the page while the glass itself is moving, which nothing else says. */
  let frame = 0;
  let until = 0;
  const follow = () => {
    until = performance.now() + MOVING;
    frame ||= requestAnimationFrame(function step(now) {
      place();
      frame = now < until ? requestAnimationFrame(step) : 0;
    });
  };
  const moving = ({ target }: Event) => {
    if ((target as Element).contains?.(glass)) follow();
  };

  const take = () => {
    last = performance.now();
    const originals = page.querySelectorAll("*");
    if (originals.length > MOST || !glass.offsetWidth) {
      copy?.remove();
      copy = null;
      return onChange(false);
    }
    const next = page.cloneNode(true) as HTMLElement;
    const twins = next.querySelectorAll("*");
    copies = new Map();
    originals.forEach((original, i) => {
      const twin = twins[i];
      twin.removeAttribute("id");
      if (original instanceof HTMLCanvasElement && original.width) {
        (twin as HTMLCanvasElement).getContext("2d")?.drawImage(original, 0, 0);
      }
      if (original.matches(SCROLLS)) copies.set(original, twin);
    });
    next.removeAttribute("id");
    next.style.cssText = `position:absolute;left:0;top:0;width:${page.offsetWidth}px;height:${page.offsetHeight}px;transform-origin:0 0`;
    if (copy) copy.replaceWith(next);
    else glass.append(next);
    copy = next;
    copies.forEach((twin, original) => (twin.scrollLeft = original.scrollLeft));
    place();
    onChange(true);
  };

  // At once after a quiet spell, and again when whatever is going on has finished.
  const changed = () => {
    clearTimeout(timer);
    if (performance.now() - last > 1000) take();
    timer = window.setTimeout(take, QUIET);
  };

  const scrolled = ({ target }: Event) => {
    const twin = copies.get(target as Element);
    if (twin) twin.scrollLeft = (target as Element).scrollLeft;
    else place();
  };

  const changes = new MutationObserver(changed);
  changes.observe(page, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["class", "style", "src", "aria-pressed", "data-picked"],
  });
  const sizes = new ResizeObserver(changed);
  sizes.observe(page);
  addEventListener("scroll", scrolled, { capture: true, passive: true });
  addEventListener("transitionrun", moving);
  take();
  follow();

  return () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    removeEventListener("transitionrun", moving);
    changes.disconnect();
    sizes.disconnect();
    removeEventListener("scroll", scrolled, { capture: true });
    copy?.remove();
  };
};
