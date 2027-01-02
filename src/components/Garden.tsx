import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { WateringCan } from "@/components/WateringCan";
import { useConfessedDays } from "@/hooks/use-confessed-days";
import { usePhase, useToday } from "@/hooks/use-today";
import { buzz } from "@/lib/buzz";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";
import { HUES } from "@/lib/garden/draw";
import { createGarden, type GardenScene } from "@/lib/garden/scene";
import { daysWithout, parseGrowth, SNAIL, thirsty, TUMBLEWEED } from "@/lib/garden/plants";
import { dayNumber } from "@/lib/picture/design";
import { readSetting, writeSetting } from "@/lib/storage";

/** What has grown, less what has closed up overnight. */
const readGrowth = (today: string) =>
  thirsty(parseGrowth(readSetting("garden")), readSetting("gardenWatered"), today);

const daysDry = (today: string) => daysWithout(readSetting("gardenWatered"), today);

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

/** For a garden that had gone without: streams in the desert. */
const CAME_BACK = IN_BLOOM[3];

/** What's become of it, when it's been a few days. Always with the way back. */
const neglected = (days: number) => {
  const many = ["Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][days - 4] ?? days;
  if (days >= 7) return `${many} days without water. Even the tumbleweed is worried about you. One watering brings it all back.`;
  if (days >= TUMBLEWEED) return `${many} days without water, and now there’s a tumbleweed. One watering brings it all back.`;
  if (days >= SNAIL) return "Three days without water. A snail has moved in, and it isn’t paying rent. Water them to bring them back.";
  return "Two days without water. Your flowers are being very brave about it.";
};

/** What the snail has to say, one each time it's tapped. */
const SNAIL_SAYS = [
  "“No rush. I’m the last one who’d rush you.”",
  "“I came for the shade. There isn’t any.”",
  "“Lovely place. Could use some rain.”",
  "“I’ve told the daisies you’re coming.”",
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
  /** For the snail. */
  says?: string;
}

/** Which day a flower grew from, said over it when it's tapped. */
const FlowerNote = ({ note }: { note: Note }) => {
  const confession = note.wild || note.says ? null : getDailyConfession(fromDayKey(note.key));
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
        <p className="leading-snug">
          {note.says ?? "A wild flower. Every day you confess plants one of your own."}
        </p>
      )}
    </div>
  );
};

/**
 * A flower for every day someone has confessed, in the grass at the foot of the home page. They
 * grow when they're watered, close up each night, and open again with the next day's water. Left for
 * days it all dries out and a snail moves in, but nothing dies: one watering brings it back. The
 * sky goes by the time of day. Carry the can over them, or press it and it goes by itself. Tap one to see
 * its day.
 */
export const Garden = () => {
  const { days } = useConfessedDays();
  const today = useToday();
  const phase = usePhase();
  const section = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const can = useRef<HTMLButtonElement>(null);
  const scene = useRef<GardenScene | null>(null);
  const grip = useRef<{ x: number; y: number; carried: boolean } | null>(null);
  const brushedAt = useRef(0);
  const firstDays = useRef(days);
  const todayNow = useRef(today);
  const justWatered = useRef(false);
  const snailSaid = useRef(0);
  const wasDry = useRef(daysDry(today));
  const [wateredOn, setWateredOn] = useState(() => readSetting("gardenWatered"));
  const [inBloom, setInBloom] = useState(false);
  const [cameBack, setCameBack] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => {
    if (!box.current || !canvas.current || !can.current) return;
    scene.current = createGarden({
      box: box.current,
      canvas: canvas.current,
      can: can.current,
      growth: readGrowth(todayNow.current),
      days: firstDays.current,
      without: wasDry.current,
      onWatered: (growth) => {
        justWatered.current = true;
        writeSetting("garden", JSON.stringify(growth));
        writeSetting("gardenWatered", todayNow.current);
        setWateredOn(todayNow.current);
      },
      onBloom: (now) => {
        // Felt only when watering did it, not when the page opens on a garden in bloom.
        if (now && justWatered.current) buzz([10, 50, 10, 50, 16]);
        if (now) setCameBack(justWatered.current && wasDry.current >= SNAIL);
        setInBloom(now);
      },
      onEarth: (colour) => {
        const footer = section.current?.closest("footer");
        if (colour) footer?.style.setProperty("--garden-earth", colour.replace(/^rgb\(|\)$/g, ""));
        else footer?.style.removeProperty("--garden-earth");
      },
    });
    return () => scene.current?.destroy();
  }, []);

  // A new day, or a newly confessed one. Past midnight, the flowers close while open.
  useEffect(() => {
    firstDays.current = days;
    todayNow.current = today;
    wasDry.current = daysDry(today);
    scene.current?.setDays(days, readGrowth(today), wasDry.current);
  }, [days, today]);

  useEffect(() => scene.current?.look(), [phase]);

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
      says: hit.key === "snail" ? SNAIL_SAYS[snailSaid.current++ % SNAIL_SAYS.length] : undefined,
      left: Math.min(Math.max(12, hit.x - NOTE_WIDTH / 2), width - NOTE_WIDTH - 12),
      bottom: height - hit.y + 14,
    });
  };

  const bloom = cameBack ? CAME_BACK : IN_BLOOM[dayNumber(fromDayKey(today)) % IN_BLOOM.length];
  const without = daysWithout(wateredOn, today);

  return (
    <section
      ref={section}
      id="garden"
      aria-labelledby="garden-name"
      data-sky={phase}
      className="garden-sky relative scroll-mb-[calc(var(--tabs)+8px)]"
    >
      <div className="mx-auto max-w-[76rem] px-5 md:px-8">
        <h2 id="garden-name" className="heading">
          Your garden
        </h2>
        <div role="status" className="mt-2 min-h-[6.5rem] max-w-md">
          {inBloom ? (
            <div className="duration-700 animate-in fade-in-0 motion-reduce:animate-none">
              <p className="font-scripture leading-relaxed">{bloom.words}</p>
              <p className="mt-0.5 text-sm font-medium">{bloom.where}</p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              {days.length === 0
                ? "Every day you confess plants a flower here."
                : without >= 2
                  ? neglected(without)
                  : without === 1
                  ? "Your flowers closed for the night. Water them and they’ll open."
                  : "A flower for every day you’ve confessed. Water them and they’ll grow."}
            </p>
          )}
        </div>
      </div>
      <div
        ref={box}
        onPointerMove={handleBrush}
        onClick={handleTap}
        className="relative h-[190px] select-none md:h-[215px]"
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
          className="absolute bottom-0.5 right-[max(16px,calc((100%-76rem)/2+32px))] w-[78px] origin-[60.5%_64%] cursor-grab touch-none rounded-2xl active:cursor-grabbing md:w-[92px]"
        >
          <WateringCan web={without >= SNAIL} className="pointer-events-none block w-full overflow-visible" />
        </button>
      </div>
    </section>
  );
};
