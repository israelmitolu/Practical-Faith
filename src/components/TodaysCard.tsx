import { useEffect, useMemo, useRef, useState } from "react";
import { MarkedPassage } from "@/components/MarkedPassage";
import { SHAPES, type Design } from "@/lib/picture/design";
import { drawPicture, type Words } from "@/lib/picture/draw";
import type { BuiltInConfession } from "@/lib/types";
import { cn } from "@/lib/utils";

const { width: WIDE, height: TALL } = SHAPES.post;
/** A length on the image, as a share of the card's width. */
const on = (length: number) => `${(length / WIDE) * 100}cqw`;

/**
 * Today's image with its words as real text, in exactly the same place, so that the
 * highlighter can go over them once they're confessed.
 */
export const TodaysCard = ({
  confession,
  design,
  marked,
  onFinished,
  still,
}: {
  confession: BuiltInConfession;
  design: Design;
  marked: boolean;
  onFinished: (at: { x: number; y: number }) => void;
  still: boolean;
}) => {
  const frame = useRef<HTMLSpanElement>(null);
  const [words, setWords] = useState<Words>();

  useEffect(() => {
    let left = false;
    const element = frame.current!;
    /** The width it was drawn at, in the screen's own pixels. */
    let drawnAt = 0;
    const wanted = () =>
      Math.min(WIDE, Math.round(element.clientWidth * Math.min(devicePixelRatio, 3)));

    const draw = () => {
      const width = wanted();
      if (!width) return;
      drawnAt = width;
      void drawPicture({ confession, design, shape: "post", width, wordless: true }).then(
        ({ canvas, words }) => {
          if (left || width !== drawnAt) return;
          canvas.className = "h-full w-full";
          element.replaceChildren(canvas);
          setWords(words);
        }
      );
    };
    draw();
    // Drawn again when it has grown enough to look soft, such as when an installed app
    // opens before the screen has settled.
    const sizes = new ResizeObserver(() => {
      if (!drawnAt || wanted() > drawnAt * 1.15) draw();
    });
    sizes.observe(element);
    return () => {
      left = true;
      sizes.disconnect();
    };
  }, [confession, design]);

  const style = useMemo(
    () =>
      words && {
        top: on(words.top),
        left: on(words.margin),
        right: on(words.margin),
        font: `${words.font.style} ${on(words.size)}/${words.font.leading} "${words.font.family}"`,
        textAlign: words.align,
        color: words.colour,
        textShadow: words.on === "dark" ? "0 0 0.35em rgb(0 0 0 / 0.35)" : undefined,
      },
    [words]
  );

  return (
    <div
      className="relative [container-type:inline-size]"
      style={{ aspectRatio: `${WIDE} / ${TALL}` }}
    >
      <div className="absolute inset-0 overflow-hidden rounded-3xl bg-accent shadow-lg">
        <span
          ref={frame}
          aria-hidden="true"
          className={cn(
            "block h-full w-full transition-opacity duration-500 motion-reduce:transition-none",
            !words && "opacity-0"
          )}
        />
      </div>
      {words && style ? (
        <MarkedPassage
          text={words.lines.join("\n")}
          style={style}
          marked={marked}
          onFinished={onFinished}
          still={still}
          mark={`var(--mark-${confession.category})`}
          inkClass={words.on && `ink-${words.on}`}
        />
      ) : (
        <p className="sr-only">{confession.text}</p>
      )}
      <p className="sr-only">{confession.scripture}</p>
    </div>
  );
};
