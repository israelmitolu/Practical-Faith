/*
 * Safari can't bend what's behind a piece of glass, but it can bend what's in one. So there, a
 * bar of glass holds a copy of the page, kept exactly over the real one as it scrolls. Only
 * what's near the glass is copied: Safari won't filter anything as tall as a chapter.
 */

/** How far above and below the glass the copy goes, in pixels. */
const REACH = 260;
/** Scrolled this far since it was copied, what's coming has to be copied too. */
const FAR = 180;
/** How long the page has to be quiet before it's copied again. */
const QUIET = 160;
/** How far past the glass what it shows comes from. */
const EDGE = 24;
/** As long as the glass or the page takes to move into place. */
const MOVING = 900;

/** Something no taller than this keeps its height, since things can be placed from its foot. */
const SMALL = 700;

/** What's moved by the scroll itself, in a way the copy isn't. */
const DRIFTS = ".hero-picture";

const SCROLLS = "[class*='overflow-x-auto'], .strip";

interface Copying {
  /** What's wanted of the page, in the window. */
  top: number;
  bottom: number;
  /** Rows that scroll sideways, and their copies. */
  scrollers: Map<Element, Element>;
  /** Something that's been copied, to line the rest up by. */
  anchor?: { top: number; copy: Element };
}

/** In place of something too far away to be seen. In anything tall, it takes up no height. */
const placeholder = ({ width, height }: DOMRect, { position, margin }: CSSStyleDeclaration, whole: boolean) => {
  const box = document.createElement("div");
  box.style.cssText =
    position === "absolute" || position === "fixed"
      ? "display:none"
      : `position:static;flex:none;width:${width}px;${whole ? `height:${height}px;margin:${margin}` : "height:0;margin-block:0"}`;
  return box;
};

/** A copy of an element, and of what's in it that's wanted. */
const copyOf = (element: Element, now: Copying) => {
  const copy = element.cloneNode(element instanceof SVGElement) as Element;
  copy.removeAttribute("id");
  // Two radio buttons of one name can't both be on, and the page's own has to stay so.
  copy.removeAttribute("name");
  if (element.matches(DRIFTS)) {
    (copy as HTMLElement | SVGElement).style.transform = getComputedStyle(element).transform;
  }
  if (element instanceof SVGElement) return copy;
  if (element instanceof HTMLCanvasElement && element.width) {
    // Drawn without the graphics chip, or it would get a layer that the lens can't reach.
    (copy as HTMLCanvasElement).getContext("2d", { willReadFrequently: true })?.drawImage(element, 0, 0);
  }
  if (element.matches(SCROLLS)) now.scrollers.set(element, copy);
  const small = element.getBoundingClientRect().height <= SMALL;
  for (const child of element.childNodes) {
    if (!(child instanceof Element)) {
      copy.append(child.cloneNode());
      continue;
    }
    const rect = child.getBoundingClientRect();
    if (child instanceof HTMLElement && rect.height && (rect.bottom < now.top || rect.top > now.bottom)) {
      const style = getComputedStyle(child);
      // Words in a line have to stay, or the line would break somewhere else.
      if (!style.display.startsWith("inline")) {
        copy.append(placeholder(rect, style, small));
        continue;
      }
    }
    const twin = copyOf(child, now);
    copy.append(twin);
    // Something that begins in view, since what's above that isn't all there.
    if (!now.anchor && rect.height && rect.top >= now.top && rect.top < now.bottom) {
      now.anchor = { top: rect.top, copy: twin };
    }
  }
  return copy;
};

/** Keeps a copy of `page` in `glass`. `onChange` hears whether there is one. Returns a way to stop. */
export const mirror = (glass: HTMLElement, page: HTMLElement, onChange: (on: boolean) => void) => {
  /** What moves the copy. It stays by the glass, since where it starts counts towards what
   *  Safari has to filter. */
  const mover = document.createElement("div");
  mover.style.cssText = "position:absolute;left:0;top:0;height:0";
  glass.append(mover);
  let copy: HTMLElement | null = null;
  let scrollers = new Map<Element, Element>();
  let timer = 0;
  let last = 0;
  let odd = false;
  /** Where the page was against the glass when it was copied. */
  let taken = 0;

  const place = () => {
    if (!copy) return;
    const from = page.getBoundingClientRect();
    const to = glass.getBoundingClientRect();
    const moved = from.top - to.top - taken;
    if (Math.abs(moved) > FAR) return take();
    mover.style.transform = `translate(${from.left - to.left}px, ${moved}px)`;
    // Safari would only draw the part that changed again, without the lens beside it. A change
    // to what's behind both, too faint to see, has it draw the whole.
    odd = !odd;
    glass.closest<HTMLElement>("[data-lens]")!.style.backgroundColor = `rgb(0 0 0 / ${odd ? 0.01 : 0.02})`;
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
    if (!glass.offsetWidth) {
      copy?.remove();
      copy = null;
      return onChange(false);
    }
    const from = page.getBoundingClientRect();
    const to = glass.getBoundingClientRect();
    scrollers = new Map();
    const now: Copying = { top: to.top - REACH, bottom: to.bottom + REACH, scrollers };
    const next = copyOf(page, now) as HTMLElement;
    taken = from.top - to.top;
    mover.style.transform = "";
    next.style.cssText = `width:${page.offsetWidth}px;margin-top:0`;
    if (copy) copy.replaceWith(next);
    else mover.append(next);
    copy = next;
    // What's above isn't there to push it down, so it's put where it belongs.
    if (now.anchor) {
      const { top, copy: twin } = now.anchor;
      next.style.marginTop = `${top - twin.getBoundingClientRect().top}px`;
    }
    scrollers.forEach((twin, original) => (twin.scrollLeft = original.scrollLeft));
    place();
    onChange(true);
  };

  // At once after a quiet spell, and again when whatever is going on has finished.
  const changed = () => {
    clearTimeout(timer);
    const now = performance.now();
    if (now - last > 1000 && now - swiped > QUIET) take();
    timer = window.setTimeout(take, QUIET);
  };

  /** When a row was last swiped that isn't under the glass. */
  let swiped = -QUIET;
  const scrolled = ({ target }: Event) => {
    const twin = scrollers.get(target as Element);
    if (!twin) return place();
    const row = (target as Element).getBoundingClientRect();
    const bar = glass.getBoundingClientRect();
    if (row.bottom > bar.top - EDGE && row.top < bar.bottom + EDGE) {
      twin.scrollLeft = (target as Element).scrollLeft;
      return place();
    }
    // Nobody can see it in the glass, and drawing it all again would hold up the swipe.
    swiped = performance.now();
    clearTimeout(timer);
    timer = window.setTimeout(take, QUIET);
  };

  const changes = new MutationObserver((all) => {
    // How far the day's picture has been swiped, which `scrolled` sees to.
    if (all.some(({ target }) => !(target as Element).matches?.(".hero"))) changed();
  });
  changes.observe(page, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["class", "style", "src", "aria-pressed", "data-picked", "data-shown"],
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
    mover.remove();
  };
};
