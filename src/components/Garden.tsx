import { useEffect, useRef, useState, type PointerEvent } from "react";
import { WateringCan } from "@/components/WateringCan";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { createGarden, type GardenScene } from "@/lib/garden/scene";
import { parseGrowth } from "@/lib/garden/plants";
import { readSetting, writeSetting } from "@/lib/storage";

const readGrowth = () => parseGrowth(readSetting("garden"));

/** A finger hides what is under it, so the can is held a little above. */
const ABOVE_FINGER = 44;

/**
 * A flower for every day someone has confessed. They grow when they're watered, and
 * never wilt. Carry the can over them, or press it and it goes by itself.
 */
export const Garden = () => {
  const { days } = useConfessedDays();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const can = useRef<HTMLButtonElement>(null);
  const scene = useRef<GardenScene | null>(null);
  const grip = useRef<{ x: number; y: number; carried: boolean } | null>(null);
  const brushedAt = useRef(0);
  const firstDays = useRef(days);
  const [watered, setWatered] = useState(() => Object.keys(readGrowth()).length > 0);
  const [inBloom, setInBloom] = useState(false);

  useEffect(() => {
    if (!box.current || !canvas.current || !can.current) return;
    scene.current = createGarden({
      box: box.current,
      canvas: canvas.current,
      can: can.current,
      growth: readGrowth(),
      days: firstDays.current,
      onWatered: (growth) => {
        writeSetting("garden", JSON.stringify(growth));
        setWatered(true);
      },
      onBloom: setInBloom,
    });
    return () => scene.current?.destroy();
  }, []);

  useEffect(() => {
    firstDays.current = days;
    scene.current?.setDays(days, readGrowth());
  }, [days]);

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, y: e.clientY, carried: false };
  };

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    const from = grip.current;
    if (!from) return;
    const [x, y] = [e.clientX - from.x, e.clientY - from.y];
    if (!from.carried && Math.hypot(x, y) < 6) return;
    from.carried = true;
    scene.current?.hold(x, y - (e.pointerType === "touch" ? ABOVE_FINGER : 0));
  };

  const handleUp = () => {
    if (grip.current?.carried) scene.current?.letGo();
    // The click that follows still needs to know it was carried.
    setTimeout(() => (grip.current = null));
  };

  const handleBrush = (e: PointerEvent<HTMLDivElement>) => {
    const { left, top } = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - left;
    scene.current?.brush(x, e.clientY - top, x - brushedAt.current);
    brushedAt.current = x;
  };

  const words = inBloom
    ? "“I have planted, Apollos watered; but God gave the increase.”"
    : !watered && "These could use some water.";

  return (
    <div
      ref={box}
      onPointerMove={handleBrush}
      className="relative h-64 select-none md:h-72"
    >
      <div role="status" className="max-w-[17rem] -rotate-1 font-hand text-xl leading-snug md:max-w-md md:text-2xl md:leading-snug">
        {words && <p>{words}</p>}
        {inBloom && (
          <p className="text-lg text-muted-foreground md:text-xl">1 Corinthians 3:6</p>
        )}
      </div>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <button
        ref={can}
        type="button"
        aria-label="Water the garden"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onClick={() => {
          if (!grip.current?.carried) scene.current?.waterAll();
        }}
        className="absolute bottom-3 right-0 w-[5.5rem] origin-[60.5%_64%] cursor-grab touch-none rounded-2xl active:cursor-grabbing md:w-[6.5rem]"
      >
        <WateringCan className="pointer-events-none block w-full overflow-visible" />
      </button>
    </div>
  );
};
