import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** How many cards show, with the rest waiting under them. */
export const SHOWN = 3;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Puts a card where it belongs: 0 is the front, 1 the next one back, -1 put aside. */
const place = (card: HTMLElement, position: number) => {
  const { style } = card;
  style.visibility = position <= -1 || position >= SHOWN ? "hidden" : "visible";
  style.opacity = String(clamp(position < 0 ? (1 + position) * 2.5 : SHOWN - position, 0, 1));
  style.transform =
    position === 0
      ? "none"
      : position < 0
        ? `translateX(${position * 108}%) rotate(${position * 8}deg)`
        : `translateX(${position * 0.8}rem) rotate(${position * 1.4}deg) scale(${1 - position * 0.05})`;
};

/**
 * A stack of cards. Swipe the front one aside for the next, or swipe back to return it.
 * Everything follows from one number: which card is at the front, and how far it has got.
 */
export const useDeck = (count: number) => {
  const [index, setIndex] = useState(0);
  /** False while any card is moving. */
  const [still, setStill] = useState(true);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const at = useRef(0);
  const frame = useRef(0);
  const grip = useRef<{
    x: number;
    from: number;
    held: boolean;
    speed: number;
    last: { at: number; time: number };
  } | null>(null);
  const swiped = useRef(false);

  const apply = useCallback(
    () => cards.current.forEach((card, i) => card && place(card, i - at.current)),
    []
  );
  // Cards join the stack as it's gone through.
  useLayoutEffect(apply);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const go = useCallback(
    (to: number, speed = 0) => {
      const target = clamp(to, 0, count - 1);
      setIndex(target);
      cancelAnimationFrame(frame.current);
      const finish = () => {
        at.current = target;
        apply();
        setStill(true);
      };
      if (prefersReducedMotion()) return finish();
      setStill(false);
      let before = performance.now();
      const step = (now: number) => {
        // A spring, in steps small enough to hold when frames are late.
        for (let left = Math.min(0.064, (now - before) / 1000); left > 0; left -= 0.008) {
          const dt = Math.min(0.008, left);
          speed += ((target - at.current) * 190 - speed * 25) * dt;
          at.current += speed * dt;
        }
        before = now;
        if (Math.abs(target - at.current) < 0.002 && Math.abs(speed) < 0.02) return finish();
        apply();
        frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    },
    [apply, count]
  );

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    swiped.current = false;
    if (e.button !== 0) return;
    const last = { at: at.current, time: e.timeStamp };
    grip.current = { x: e.clientX, from: at.current, held: false, speed: 0, last };
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const held = grip.current;
    if (!held) return;
    const moved = held.x - e.clientX;
    if (!held.held) {
      if (Math.abs(moved) < 8) return;
      held.held = swiped.current = true;
      held.x = e.clientX;
      held.from = at.current;
      cancelAnimationFrame(frame.current);
      e.currentTarget.setPointerCapture(e.pointerId);
      setStill(false);
      return;
    }
    const to = held.from + moved / e.currentTarget.clientWidth;
    const within = clamp(to, 0, count - 1);
    // Past either end it gives a little, so it's clear there's nothing there.
    at.current = within + (to - within) * 0.2;
    const time = (e.timeStamp - held.last.time) / 1000;
    if (time > 0) {
      held.speed = held.speed * 0.4 + ((at.current - held.last.at) / time) * 0.6;
      held.last = { at: at.current, time: e.timeStamp };
    }
    apply();
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const held = grip.current;
    grip.current = null;
    if (!held?.held) return;
    const speed = e.timeStamp - held.last.time > 80 ? 0 : clamp(held.speed, -6, 6);
    const lean = at.current - index + speed * 0.18;
    go(index + (lean > 0.28 ? 1 : lean < -0.28 ? -1 : 0), speed);
  };

  return {
    index,
    still,
    go,
    /** Whether the press that just ended moved the cards, and so isn't a tap. */
    wasSwiped: () => swiped.current,
    card: (i: number) => (element: HTMLElement | null) => {
      cards.current[i] = element;
    },
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
};
