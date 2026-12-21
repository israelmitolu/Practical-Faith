import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { addInk, seedFrom, strokePath, type Ink, type Line } from "@/lib/marker";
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
  /** Broken into lines already, so it sits just where it does on the shared image. */
  text: string;
  style: CSSProperties;
  marked: boolean;
  /** The last of the ink is down. Gives the spot, in window coordinates. */
  onFinished: (at: Point) => void;
  /** False while the card is moving or put aside, and can't be measured. */
  still: boolean;
  /** The colour of the ink, and the class that says what it's on. */
  mark: string;
  inkClass?: string;
}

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
 * Words that a highlighter goes over, one line after the other, once they've been
 * confessed. The ink is decoration: what it means is said by the button that sets
 * `marked`.
 */
export const MarkedPassage = ({
  text,
  style,
  marked,
  onFinished,
  still,
  mark,
  inkClass,
}: MarkedPassageProps) => {
  const box = useRef<HTMLDivElement>(null);
  const paragraph = useRef<HTMLParagraphElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const layout = useRef<{ lines: Line[]; words: Word[] }>({ lines: [], words: [] });
  const ink = useRef<Ink[]>([]);
  /** True while the ink already matches `marked`, so there is nothing to animate. */
  const settled = useRef(marked);
  const frame = useRef(0);
  const seed = seedFrom(text);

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

  const finish = useCallback(() => {
    const last = layout.current.lines[layout.current.lines.length - 1];
    const origin = box.current?.getBoundingClientRect();
    if (last && origin) {
      onFinished({ x: origin.left + last.right, y: origin.top + last.y });
    }
  }, [onFinished]);

  /** The ink goes over the words by itself, one line after the other. */
  const sweep = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const { lines } = layout.current;
    const total = lines.reduce((sum, l) => sum + l.right - l.left, 0);
    const time = Math.min(1900, Math.max(700, lines.length * 340));
    const lift = 70;
    let at = 0;
    const passes = lines.map((line) => {
      const duration = ((line.right - line.left) / total) * time;
      const pass = { line, begins: at, duration };
      at += duration + lift;
      return pass;
    });
    const began = performance.now();

    const step = (now: number) => {
      const elapsed = now - began;
      for (const [i, { line, begins, duration }] of passes.entries()) {
        const t = (elapsed - begins) / duration;
        if (t <= 0) break;
        const x = line.left + (line.right - line.left) * smooth(Math.min(1, t));
        ink.current[i] = addInk(null, line, line.left, x);
      }
      draw();
      if (elapsed < at - lift) frame.current = requestAnimationFrame(step);
      else finish();
    };
    frame.current = requestAnimationFrame(step);
  }, [draw, finish]);

  // Measure at first, and again whenever the text could have wrapped differently.
  useLayoutEffect(() => {
    const boxElement = box.current;
    if (!still || !boxElement || !paragraph.current) return;
    const update = () => {
      if (!paragraph.current) return;
      const next = measure(boxElement, paragraph.current);
      if (JSON.stringify(next) === JSON.stringify(layout.current)) return;
      layout.current = next;
      ink.current = settled.current ? fullInk() : next.lines.map(() => null);
      setLines(next.lines);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(boxElement);
    void document.fonts.ready.then(update);
    return () => observer.disconnect();
  }, [text, style, still]);

  useLayoutEffect(draw, [lines, draw]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // `marked` changed: lay the ink, or take it away.
  useEffect(() => {
    if (marked === settled.current) return;
    settled.current = marked;
    if (marked) {
      if (!prefersReducedMotion()) return sweep();
      ink.current = fullInk();
      draw();
      finish();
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
  }, [marked, sweep, draw, finish]);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0">
      <svg
        ref={svg}
        aria-hidden="true"
        className={cn("absolute inset-0 h-full w-full overflow-visible", inkClass)}
        style={{ "--mark": mark } as CSSProperties}
      >
        {lines.map((_, i) => (
          <g key={i}>
            <path fill="var(--mark)" />
            <path fill="black" fillOpacity=".04" />
          </g>
        ))}
      </svg>
      <p ref={paragraph} className="absolute whitespace-pre" style={style}>
        {text}
      </p>
    </div>
  );
};
