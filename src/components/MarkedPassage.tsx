import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import { MarkerPen } from "@/components/MarkerPen";
import {
  addInk,
  coverage,
  seedFrom,
  strokePath,
  type Ink,
  type Line,
} from "@/lib/marker";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface Word {
  line: number;
  left: number;
  right: number;
}

interface Point {
  x: number;
  y: number;
}

interface MarkedPassageProps {
  text: string;
  marked: boolean;
  /** Someone marked the whole passage by hand. */
  onMarkedByHand: () => void;
  /** The last of the ink is down. Gives the spot, in window coordinates. */
  onFinished: (at: Point) => void;
  /** Where the pen lies when nobody is using it. */
  restRef: RefObject<HTMLElement>;
  className?: string;
}

/** This much marked counts as all of it. Nobody should have to chase a full stop. */
const ENOUGH = 0.93;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Finds each line of the text, and where its words are. */
const measure = (box: HTMLElement, paragraph: HTMLElement) => {
  const node = paragraph.firstChild;
  const lines: Line[] = [];
  const words: Word[] = [];
  if (!node) return { lines, words };

  const origin = box.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(paragraph).fontSize);
  const range = document.createRange();

  for (const match of (node.textContent ?? "").matchAll(/\S+/g)) {
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const rect = range.getBoundingClientRect();
    const left = rect.left - origin.left;
    const right = rect.right - origin.left;
    const y = (rect.top + rect.bottom) / 2 - origin.top + size * 0.03;
    const line = lines[lines.length - 1];
    if (line && Math.abs(line.y - y) < size / 2) line.right = right;
    else lines.push({ left, right, y, height: size * 0.98 });
    words.push({ line: lines.length - 1, left, right });
  }
  return { lines, words };
};

/**
 * Text to go over with a highlighter: drag along the words and the ink follows, or
 * set `marked` and the pen does it. The ink is decoration. What it means is said by
 * the button that sets `marked`, which is also how to do this from a keyboard.
 */
export const MarkedPassage = ({
  text,
  marked,
  onMarkedByHand,
  onFinished,
  restRef,
  className,
}: MarkedPassageProps) => {
  const box = useRef<HTMLDivElement>(null);
  const paragraph = useRef<HTMLParagraphElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pen = useRef<SVGSVGElement>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const layout = useRef<{ lines: Line[]; words: Word[] }>({ lines: [], words: [] });
  const ink = useRef<Ink[]>([]);
  /** True while the ink already matches `marked`, so there is nothing to animate. */
  const settled = useRef(marked);
  const frame = useRef(0);
  const seed = seedFrom(text);

  // The pen
  const penAt = useRef<Point | null>(null);
  const penTarget = useRef<Point>({ x: 0, y: 0 });
  const penSpeed = useRef(0.14);
  const penFrame = useRef(0);

  const placePen = useCallback(() => {
    if (!pen.current || !penAt.current) return;
    const { x, y } = penAt.current;
    pen.current.style.transform = `translate(${x}px, ${y}px)`;
    pen.current.style.visibility = "visible";
  }, []);

  const movePen = useCallback(
    (to: Point, speed: number) => {
      penTarget.current = to;
      penSpeed.current = speed;
      if (!penAt.current || speed === 1) {
        penAt.current = { ...to };
        placePen();
        return;
      }
      cancelAnimationFrame(penFrame.current);
      const step = () => {
        const at = penAt.current!;
        const dx = penTarget.current.x - at.x;
        const dy = penTarget.current.y - at.y;
        const done = Math.hypot(dx, dy) < 0.3;
        at.x += done ? dx : dx * penSpeed.current;
        at.y += done ? dy : dy * penSpeed.current;
        placePen();
        if (!done) penFrame.current = requestAnimationFrame(step);
      };
      step();
    },
    [placePen]
  );

  const restPen = useCallback(
    (jump = false) => {
      if (!box.current || !restRef.current) return;
      const origin = box.current.getBoundingClientRect();
      const rest = restRef.current.getBoundingClientRect();
      movePen(
        { x: rest.left - origin.left, y: rest.top - origin.top },
        jump || prefersReducedMotion() ? 1 : 0.12
      );
    },
    [movePen, restRef]
  );

  // The ink
  const draw = useCallback(() => {
    svg.current?.querySelectorAll("g").forEach((group, i) => {
      const line = layout.current.lines[i];
      const laid = ink.current[i];
      const [body, overlap] = group.children;
      if (!line || !laid) {
        body.setAttribute("d", "");
        overlap.setAttribute("d", "");
        return;
      }
      const bleed = line.height * 0.07;
      const from = laid.from - bleed;
      const to = laid.to + bleed;
      const { y, height } = line;
      body.setAttribute("d", strokePath({ from, to, y, height, seed: seed + i }));
      // Where the second pass overlapped the first, and stopped a little short.
      overlap.setAttribute(
        "d",
        strokePath({
          from,
          to: to - height * 0.45,
          y: y + height * 0.06,
          height: height * 0.26,
          seed: seed + i + 40,
        })
      );
    });
  }, [seed]);

  const fullInk = () =>
    layout.current.lines.map(({ left, right }) => ({ from: left, to: right }));

  /** Lets every line's ink run on to where it should end up. */
  const glide = useCallback(
    (target: Ink[], duration: number, then?: () => void) => {
      cancelAnimationFrame(frame.current);
      const start = [...ink.current];
      const began = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - began) / duration);
        ink.current = target.map((to, i) => {
          if (!to) return null;
          const from = start[i] ?? { from: to.from, to: to.from };
          return {
            from: from.from + (to.from - from.from) * smooth(t),
            to: from.to + (to.to - from.to) * smooth(t),
          };
        });
        draw();
        if (t < 1) frame.current = requestAnimationFrame(step);
        else then?.();
      };
      frame.current = requestAnimationFrame(step);
    },
    [draw]
  );

  const finish = useCallback(() => {
    const last = layout.current.lines[layout.current.lines.length - 1];
    const origin = box.current?.getBoundingClientRect();
    if (last && origin) {
      onFinished({ x: origin.left + last.right, y: origin.top + last.y });
    }
    restPen();
  }, [onFinished, restPen]);

  /** The pen goes over the words by itself, one line after the other. */
  const sweep = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const { lines } = layout.current;
    const start = [...ink.current];
    const total = lines.reduce((sum, l) => sum + l.right - l.left, 0);
    const time = Math.min(2300, Math.max(800, lines.length * 420));
    const lift = 90;
    let at = penAt.current ? 260 : 0;
    const passes = lines.map((line) => {
      const duration = ((line.right - line.left) / total) * time;
      const pass = { line, begins: at, duration };
      at += duration + lift;
      return pass;
    });
    const began = performance.now();
    if (lines[0]) movePen({ x: lines[0].left, y: lines[0].y }, 0.22);

    const step = (now: number) => {
      const elapsed = now - began;
      for (const [i, { line, begins, duration }] of passes.entries()) {
        const t = (elapsed - begins) / duration;
        if (t <= 0) break;
        const x = line.left + (line.right - line.left) * smooth(Math.min(1, t));
        ink.current[i] = addInk(start[i] ?? null, line, line.left, x);
        if (t < 1) movePen({ x, y: line.y }, 1);
        else if (passes[i + 1]) {
          const next = passes[i + 1].line;
          if (elapsed < passes[i + 1].begins) movePen({ x: next.left, y: next.y }, 0.35);
        }
      }
      draw();
      if (elapsed < at - lift) frame.current = requestAnimationFrame(step);
      else finish();
    };
    frame.current = requestAnimationFrame(step);
  }, [draw, finish, movePen]);

  // Measure at first, and again whenever the text could have wrapped differently.
  useLayoutEffect(() => {
    const boxElement = box.current;
    if (!boxElement || !paragraph.current) return;
    const update = () => {
      if (!paragraph.current) return;
      const before = layout.current;
      const next = measure(boxElement, paragraph.current);
      if (JSON.stringify(next) === JSON.stringify(before)) return restPen(true);
      const kept = before.words.map(({ line, left, right }) => {
        const laid = ink.current[line];
        const middle = (left + right) / 2;
        return !!laid && laid.from <= middle && laid.to >= middle;
      });
      layout.current = next;
      ink.current = next.lines.map(() => null);
      next.words.forEach((word, i) => {
        if (!settled.current && !kept[i]) return;
        const line = next.lines[word.line];
        ink.current[word.line] = addInk(
          ink.current[word.line],
          line,
          word.left,
          word.right
        );
      });
      setLines(next.lines);
      restPen(true);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(boxElement);
    void document.fonts.ready.then(update);
    return () => observer.disconnect();
  }, [text, restPen]);

  useLayoutEffect(draw, [lines, draw]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(penFrame.current);
    },
    []
  );

  // `marked` changed from outside: lay the ink, or take it away.
  useEffect(() => {
    if (marked === settled.current) return;
    settled.current = marked;
    if (marked) {
      if (!prefersReducedMotion()) return sweep();
      ink.current = fullInk();
      draw();
      return;
    }
    cancelAnimationFrame(frame.current);
    const element = svg.current;
    const clear = () => {
      ink.current = layout.current.lines.map(() => null);
      draw();
    };
    if (!element || prefersReducedMotion()) return clear();
    const fade = element.animate({ opacity: [1, 0] }, { duration: 260 });
    fade.onfinish = clear;
  }, [marked, sweep, draw]);

  // Marking by hand
  const hand = useRef<{ x: number; line: number; started: boolean } | null>(null);

  const at = (e: PointerEvent): Point => {
    const origin = box.current!.getBoundingClientRect();
    return { x: e.clientX - origin.left, y: e.clientY - origin.top };
  };

  const lineAt = (y: number, current?: number) => {
    const { lines } = layout.current;
    let best = 0;
    lines.forEach((line, i) => {
      if (Math.abs(line.y - y) < Math.abs(lines[best].y - y)) best = i;
    });
    // Hands drift. Stay on the line until they clearly mean the next one.
    if (current !== undefined && lines[current]) {
      const drift = Math.abs(lines[current].y - y);
      if (drift < lines[current].height * 0.85) return current;
    }
    return best;
  };

  const handleDown = (e: PointerEvent) => {
    if (marked || e.button !== 0 || layout.current.lines.length === 0) return;
    const { x, y } = at(e);
    cancelAnimationFrame(frame.current);
    hand.current = { x, line: lineAt(y), started: e.pointerType === "mouse" };
    box.current?.setPointerCapture(e.pointerId);
  };

  const handleMove = (e: PointerEvent) => {
    if (marked) return;
    const point = at(e);
    if (e.pointerType === "mouse" || hand.current?.started) movePen(point, 0.6);
    const stroke = hand.current;
    if (!stroke) return;
    if (!stroke.started) {
      if (Math.abs(point.x - stroke.x) < 6) return;
      stroke.started = true;
    }
    const line = lineAt(point.y, stroke.line);
    if (line !== stroke.line) {
      stroke.line = line;
      stroke.x = point.x;
      return;
    }
    const on = layout.current.lines[line];
    const before = ink.current[line];
    const after = addInk(before, on, stroke.x, point.x);
    ink.current[line] = after;
    stroke.x = point.x;
    draw();

    const whole = (i: Ink) => !!i && i.to - i.from > (on.right - on.left) * 0.98;
    if (whole(after) && !whole(before)) navigator.vibrate?.(8);
    if (coverage(layout.current.lines, ink.current) >= ENOUGH) complete();
  };

  const complete = () => {
    hand.current = null;
    settled.current = true;
    onMarkedByHand();
    glide(fullInk(), prefersReducedMotion() ? 1 : 260, finish);
  };

  /** Letting go tidies the ink up to whole words. */
  const handleUp = () => {
    const stroke = hand.current;
    hand.current = null;
    if (!stroke?.started || marked) return;
    const { lines, words } = layout.current;
    const tidy: Ink[] = lines.map(() => null);
    for (const word of words) {
      const laid = ink.current[word.line];
      if (!laid) continue;
      const covered =
        Math.min(laid.to, word.right) - Math.max(laid.from, word.left);
      if (covered < (word.right - word.left) * 0.4) continue;
      tidy[word.line] = addInk(
        tidy[word.line],
        lines[word.line],
        word.left,
        word.right
      );
    }
    glide(tidy, prefersReducedMotion() ? 1 : 180);
  };

  return (
    <div
      ref={box}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onPointerLeave={() => !hand.current && !marked && restPen()}
      className={cn(
        "relative isolate",
        !marked && "touch-pan-y select-none [@media(hover:hover)]:cursor-none"
      )}
    >
      <svg
        ref={svg}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-visible"
      >
        {lines.map((_, i) => (
          <g key={i}>
            <path fill="var(--mark)" />
            <path fill="black" fillOpacity=".04" />
          </g>
        ))}
      </svg>
      <p ref={paragraph} className={className}>
        {text}
      </p>
      <MarkerPen
        ref={pen}
        className="invisible pointer-events-none absolute left-0 top-0 z-10 w-14 md:w-[4.5rem]"
      />
    </div>
  );
};
