import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { drawCrop, fitCrop, type Crop } from "@/lib/photo";
import { cn } from "@/lib/utils";

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** A round window onto a photo. Drag to choose the part that shows. */
export const PhotoCrop = ({
  photo,
  crop,
  onChange,
  className,
}: {
  photo: ImageBitmap;
  crop: Crop;
  onChange: (crop: Crop) => void;
  className?: string;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const held = useRef<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => drawCrop(canvas.current!, photo, crop), [photo, crop]);

  /** Moves the window, in widths of itself. */
  const move = (x: number, y: number) => {
    const side = Math.min(photo.width, photo.height) / crop.zoom;
    onChange(
      fitCrop(photo, {
        ...crop,
        x: crop.x + (x * side) / photo.width,
        y: crop.y + (y * side) / photo.height,
      })
    );
  };

  const handleMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!held.current) return;
    const { clientWidth } = e.currentTarget;
    move((held.current.x - e.clientX) / clientWidth, (held.current.y - e.clientY) / clientWidth);
    held.current = { x: e.clientX, y: e.clientY };
  };

  const handleKey = (e: KeyboardEvent) => {
    const step = MOVES[e.key];
    if (!step) return;
    e.preventDefault();
    move(step[0] * 0.05, step[1] * 0.05);
  };

  return (
    <canvas
      ref={canvas}
      width={336}
      height={336}
      role="img"
      tabIndex={0}
      aria-label="Your photo. The arrow keys move it."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        held.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={handleMove}
      onPointerUp={() => (held.current = null)}
      onPointerCancel={() => (held.current = null)}
      onKeyDown={handleKey}
      className={cn("cursor-grab touch-none rounded-full active:cursor-grabbing", className)}
    />
  );
};
