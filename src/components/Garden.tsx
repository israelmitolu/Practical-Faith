import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { WateringCan } from "@/components/WateringCan";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { useToday } from "@/hooks/use-today";
import { buzz } from "@/lib/buzz";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";
import { HUES } from "@/lib/garden/draw";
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
      className="glass glass-thick absolute z-10 rounded-2xl px-4 py-3 duration-200 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 motion-reduce:animate-none"
      style={{ left: note.left, bottom: note.bottom, width: NOTE_WIDTH }}
    >
      {confession ? (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: HUES[confession.category][0] }}
            />
            {longDate.format(fromDayKey(note.key))}
          </p>
          <p className="mt-1.5 line-clamp-3 font-scripture leading-snug">{confession.text}</p>
        </>
      ) : (
        <p className="leading-snug">A wild flower. Every day you confess plants one of your own.</p>
      )}
    </div>
  );
};

const HILLS = [
  {
    d: "M0 110C140 40 290 20 430 74S720 150 880 78 1110 24 1200 62V200H0Z",
    colour: "--garden-far",
    height: "58%",
    drift: "34px",
  },
  {
    d: "M0 74C160 20 300 96 470 110S800 30 950 46 1130 104 1200 96V200H0Z",
    colour: "--garden-near",
    height: "38%",
    drift: "16px",
  },
];

/** The sky and the hills behind it. Morning in the light, and night in the dark. */
const Landscape = () => (
  <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
    <div className="garden-sky absolute inset-0" />
    <div className="garden-sun absolute right-10 top-10 h-14 w-14 rounded-full md:right-[18%] md:top-[16%] md:h-24 md:w-24" />
    {HILLS.map(({ d, colour, height, drift }) => (
      <svg
        key={d}
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        className="garden-hill absolute -bottom-px left-[-4%] w-[108%]"
        style={{ height, fill: `rgb(var(${colour}))`, "--drift": drift } as CSSProperties}
      >
        <path d={d} />
      </svg>
    ))}
  </div>
);

/**
 * A flower for every day someone has confessed, at the foot of the home page. They grow when
 * they're watered, close up each night, and open again with the next day's water. None of them
 * ever wilts. Carry the can over them, or press it and it goes by itself. Tap one to see its day.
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
      left: Math.min(Math.max(12, hit.x - NOTE_WIDTH / 2), width - NOTE_WIDTH - 12),
      bottom: height - hit.y + 14,
    });
  };

  const bloom = IN_BLOOM[dayNumber(fromDayKey(today)) % IN_BLOOM.length];

  return (
    <section
      id="garden"
      aria-labelledby="garden-name"
      className="relative isolate scroll-mb-[calc(var(--tabs)+8px)]"
    >
      <Landscape />
      <div className="mx-auto max-w-[76rem] px-5 md:px-8">
        <div className="pt-28">
          <h2 id="garden-name" className="title">
            Your garden
          </h2>
          <div role="status" className="mt-2 min-h-[8.5rem] max-w-md md:mt-3 md:min-h-[6.5rem] md:text-lg">
            {inBloom ? (
              <div className="duration-700 animate-in fade-in-0 motion-reduce:animate-none">
                <p className="font-scripture text-lg leading-relaxed md:text-xl md:leading-relaxed">
                  {bloom.words}
                </p>
                <p className="mt-1 font-medium">{bloom.where}</p>
              </div>
            ) : (
              <p>
                {days.length === 0
                  ? "Every day you confess plants a flower here."
                  : wateredOn && wateredOn !== today
                    ? "Your flowers closed for the night. Water them and they’ll open."
                    : "A flower for every day you’ve confessed. Water them and they’ll grow."}
              </p>
            )}
          </div>
        </div>
      </div>
      <div
        ref={box}
        onPointerMove={handleBrush}
        onClick={handleTap}
        className="relative h-60 select-none md:h-64"
      >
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
          className="absolute bottom-[5px] right-[max(16px,calc((100%-76rem)/2+32px))] w-[84px] origin-[60.5%_64%] cursor-grab touch-none rounded-2xl active:cursor-grabbing md:w-[104px]"
        >
          <WateringCan className="pointer-events-none block w-full overflow-visible" />
        </button>
      </div>
    </section>
  );
};
