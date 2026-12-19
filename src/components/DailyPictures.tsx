import { useMemo, useRef, useState } from "react";
import Picture from "@/components/Picture";
import { PictureDialog } from "@/components/PictureDialog";
import { getDailyConfession } from "@/lib/data";
import { fromDayKey } from "@/lib/date";
import { dayNumber, designFor } from "@/lib/picture/design";
import { cn } from "@/lib/utils";

const DAYS = 5;
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" });

/** Today's words on a picture, and the last few days'. Each opens to share or change. */
const DailyPictures = ({ today }: { today: string }) => {
  const days = useMemo(() => {
    const date = fromDayKey(today);
    return Array.from({ length: DAYS }, (_, i) => {
      const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - i);
      return {
        label: ["Today", "Yesterday"][i] ?? weekday.format(day),
        confession: getDailyConfession(day),
        design: designFor(dayNumber(day)),
      };
    });
  }, [today]);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(days[0]);
  const pressed = useRef<HTMLButtonElement | null>(null);

  return (
    <>
      <ul className="strip snap-x scroll-px-5 items-end gap-x-4 md:gap-x-6">
        {days.map((day, i) => (
          <li
            key={day.label}
            className={cn("snap-start", i === 0 ? "w-[17rem] md:w-80" : "w-40 md:w-[10.5rem]")}
          >
            <button
              type="button"
              onClick={(e) => {
                pressed.current = e.currentTarget;
                setChosen(day);
                setOpen(true);
              }}
              className="group block w-full rounded-2xl text-left"
            >
              <Picture
                confession={day.confession}
                design={day.design}
                className="rounded-2xl shadow-md transition-transform duration-200 group-active:scale-[0.98] motion-reduce:transition-none"
              />
              <span className="mt-2.5 block font-medium decoration-2 underline-offset-4 group-hover:underline">
                {day.label}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <PictureDialog
        open={open}
        onOpenChange={setOpen}
        confession={chosen.confession}
        design={chosen.design}
        returnTo={pressed}
      />
    </>
  );
};

export default DailyPictures;
