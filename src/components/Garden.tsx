import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Mark } from "@/components/Mark";
import { WateringCan } from "@/components/WateringCan";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { useToday } from "@/hooks/use-today";
import { buzz } from "@/lib/buzz";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";
import { createGarden, type GardenScene } from "@/lib/garden/scene";
import { parseGrowth, thirsty } from "@/lib/garden/plants";
import { dayNumber } from "@/lib/picture/design";
import { readSetting, writeSetting } from "@/lib/storage";

/** What has grown, less what has closed up overnight. */
const readGrowth = (today: string) =>
  thirsty(parseGrowth(readSetting("garden")), readSetting("gardenWatered"), today);

/** A finger hides what is under it, so the can is held a little above. */
const ABOVE_FINGER = 44;
const NOTE_WIDTH = 240;

/** Said when everything is in bloom, one for each day in turn. All about water. */
const IN_BLOOM = [
  {
    words: "“You will be like a well-watered garden, like a spring whose waters never fail.”",
    where: "Isaiah 58:11",
  },
  {
    words: "“He is like a tree planted by streams of water, yielding its fruit in season, whose leaf does not wither.”",
    where: "Psalm 1:3",
  },
  {
    words: "“The LORD will open the heavens, His abundant storehouse, to send rain on your land in season.”",
    where: "Deuteronomy 28:12",
  },
  {
    words: "“For waters will gush forth in the wilderness, and streams in the desert.”",
    where: "Isaiah 35:6",
  },
];

const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

interface Note {
  key: string;
  wild: boolean;
  left: number;
  bottom: number;
}

/** Which day a flower grew from, said over it when it's tapped. */
const FlowerNote = ({ note }: { note: Note }) => {
  const confession = note.wild ? null : getDailyConfession(fromDayKey(note.key));
  return (
    <div
      aria-live="polite"
      className="glass absolute z-10 -rotate-1 rounded-2xl px-4 py-3 duration-200 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-1 motion-reduce:animate-none"
      style={{ left: note.left, bottom: note.bottom, width: NOTE_WIDTH }}
    >
      {confession ? (
        <>
          <p className="text-sm font-medium">
            <Mark category={confession.category}>{longDate.format(fromDayKey(note.key))}</Mark>
          </p>
          <p className="mt-1.5 line-clamp-3 font-confession leading-snug">{confession.text}</p>
        </>
      ) : (
        <p className="font-hand text-lg leading-snug">
          A wild flower. Every day you confess plants one of your own.
        </p>
      )}
    </div>
  );
};

/**
 * A flower for every day someone has confessed. They grow when they're watered, close
 * up each night, and open again with the next day's water. None of them ever wilts.
 * Carry the can over them, or press it and it goes by itself. Tap one to see its day.
 */
export const Garden = () => {
  const { days } = useConfessedDays();
  const today = useToday();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const can = useRef<HTMLButtonElement>(null);
  const scene = useRef<GardenScene | null>(null);
  const grip = useRef<{ x: number; y: number; carried: boolean } | null>(null);
  const brushedAt = useRef(0);
  const firstDays = useRef(days);
  const todayNow = useRef(today);
  const justWatered = useRef(false);
  const [wateredOn, setWateredOn] = useState(() => readSetting("gardenWatered"));
  const [inBloom, setInBloom] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    if (!box.current || !canvas.current || !can.current) return;
    scene.current = createGarden({
      box: box.current,
      canvas: canvas.current,
      can: can.current,
      growth: readGrowth(todayNow.current),
      days: firstDays.current,
      onWatered: (growth) => {
        justWatered.current = true;
        writeSetting("garden", JSON.stringify(growth));
        writeSetting("gardenWatered", todayNow.current);
        setWateredOn(todayNow.current);
      },
      onBloom: (now) => {
        // Felt only when watering did it, not when the page opens on a garden in bloom.
        if (now && justWatered.current) buzz([10, 50, 10, 50, 16]);
        setInBloom(now);
      },
    });
    return () => scene.current?.destroy();
  }, []);

  // A new day, or a newly confessed one. Past midnight, the flowers close while open.
  useEffect(() => {
    firstDays.current = days;
    todayNow.current = today;
    scene.current?.setDays(days, readGrowth(today));
  }, [days, today]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(timer);
  }, [note]);

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, y: e.clientY, carried: false };
    setNote(null);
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

  const handleTap = (e: MouseEvent<HTMLDivElement>) => {
    if (can.current?.contains(e.target as Node)) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const hit = scene.current?.touch(e.clientX - left, e.clientY - top);
    if (!hit || hit.key === note?.key) return setNote(null);
    setNote({
      key: hit.key,
      wild: hit.wild,
      left: Math.min(Math.max(0, hit.x - NOTE_WIDTH / 2), width - NOTE_WIDTH),
      bottom: height - hit.y + 14,
    });
  };

  const bloom = IN_BLOOM[dayNumber(fromDayKey(today)) % IN_BLOOM.length];
  const words = inBloom
    ? bloom.words
    : wateredOn !== today &&
      (wateredOn ? "They've been waiting for you." : "These could use some water.");

  return (
    <div
      ref={box}
      onPointerMove={handleBrush}
      onClick={handleTap}
      className="relative h-72 select-none md:h-80"
    >
      <div role="status" className="max-w-[17rem] -rotate-1 font-hand text-xl leading-snug md:max-w-md md:text-2xl md:leading-snug">
        {words && <p>{words}</p>}
        {inBloom && (
          <p className="text-lg text-muted-foreground md:text-xl">{bloom.where}</p>
        )}
      </div>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      {note && <FlowerNote key={note.key} note={note} />}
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
