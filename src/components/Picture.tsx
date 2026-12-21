import { useEffect, useRef, useState } from "react";
import type { Design, Shape } from "@/lib/picture/design";
import { SHAPES } from "@/lib/picture/design";
import { drawPicture } from "@/lib/picture/draw";
import { plain } from "@/lib/rich-text";
import type { Confession } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A confession on a picture, drawn at the size it's shown. */
const Picture = ({
  confession,
  design,
  shape = "post",
  className,
}: {
  confession: Confession;
  design: Design;
  shape?: Shape;
  className?: string;
}) => {
  const frame = useRef<HTMLSpanElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const element = frame.current!;
    let left = false;
    /** The width it was drawn at, in the screen's own pixels. */
    let drawnAt = 0;
    const wanted = () =>
      Math.min(
        SHAPES[shape].width,
        Math.round(element.clientWidth * Math.min(devicePixelRatio, 3))
      );

    const draw = async () => {
      const width = wanted();
      if (!width) return;
      drawnAt = width;
      const { canvas } = await drawPicture({ confession, design, shape, width });
      if (left || width !== drawnAt) return;
      canvas.className = "h-full w-full";
      canvas.setAttribute("aria-hidden", "true");
      element.replaceChildren(canvas);
      setDrawn(true);
    };

    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        void draw();
      },
      { rootMargin: "300px" }
    );
    watcher.observe(element);
    // Drawn again when it has grown enough to look soft, such as when an installed app
    // opens before the screen has settled.
    const sizes = new ResizeObserver(() => {
      if (drawnAt && wanted() > drawnAt * 1.15) void draw();
    });
    sizes.observe(element);
    return () => {
      left = true;
      watcher.disconnect();
      sizes.disconnect();
    };
  }, [confession, design, shape]);

  return (
    <span
      className={cn("block overflow-hidden bg-accent", className)}
      style={{ aspectRatio: `${SHAPES[shape].width} / ${SHAPES[shape].height}` }}
    >
      <span
        ref={frame}
        role="img"
        aria-label={plain(confession.text)}
        className={cn(
          "block h-full w-full transition-opacity duration-500 motion-reduce:transition-none",
          !drawn && "opacity-0"
        )}
      />
    </span>
  );
};

export default Picture;
