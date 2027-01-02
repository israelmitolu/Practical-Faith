import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* Small ways of choosing: one of a few, on or off, and how large. */

export const Segments = <Value extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { id: Value; label: ReactNode }[];
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}) => {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("flex gap-0.5 rounded-full bg-foreground/[0.07] p-1", className)}
    >
      {options.map((option) => (
        <label
          key={option.id}
          className={cn(
            "flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[length:min(1rem,calc(4.6vw*var(--fit,1)))] font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring [&_svg]:shrink-0 [&_svg]:h-[17.6px] [&_svg]:w-[17.6px]",
            option.id === value
              ? "bg-background text-foreground shadow-sm ring-1 ring-foreground/5 dark:bg-foreground/15"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <input
            type="radio"
            name={name}
            checked={option.id === value}
            onChange={() => onChange(option.id)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
};

export const Switch = ({
  label,
  about,
  on,
  onChange,
}: {
  label: string;
  about?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    onClick={() => onChange(!on)}
    className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg text-left"
  >
    {about ? (
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-muted-foreground">{about}</span>
      </span>
    ) : (
      label
    )}
    <span
      aria-hidden="true"
      className={cn(
        "flex h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors",
        on ? "bg-primary" : "bg-foreground/20"
      )}
    >
      <span
        className={cn(
          "h-6 w-6 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none dark:bg-background",
          on && "translate-x-5"
        )}
      />
    </span>
  </button>
);

/** How far one press of a button goes, and one notch of the slider. */
const STEP = 0.05;
const notch = (size: number) => Math.round(size / STEP) * STEP;

/**
 * A size, from small to large, to slide or to press a step at a time. `onChange` hears every
 * notch as it's slid, and `onDone` the one it's left at.
 */
export const SizeSlider = ({
  label,
  range: [min, max],
  value,
  onChange,
  onDone,
}: {
  label: string;
  range: readonly [number, number];
  value: number;
  onChange?: (value: number) => void;
  onDone?: (value: number) => void;
}) => {
  const slider = useRef<HTMLInputElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  // React's own onChange is every notch. The browser's is when it's let go.
  useEffect(() => {
    const input = slider.current!;
    const settle = () => done.current?.(notch(Number(input.value)));
    input.addEventListener("change", settle);
    return () => input.removeEventListener("change", settle);
  }, []);
  const step = (by: number) => {
    const next = Math.min(max, Math.max(min, notch(value + by)));
    onChange?.(next);
    onDone?.(next);
  };
  const percent = `${Math.round(value * 100)}%`;
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Smaller"
        tip={false}
        disabled={value <= min + STEP / 2}
        onClick={() => step(-STEP)}
        className="-ml-2 shrink-0"
      >
        <span aria-hidden="true" className="text-[15px] font-semibold">A</span>
      </Button>
      <input
        ref={slider}
        type="range"
        aria-label={label}
        aria-valuetext={percent}
        min={min}
        max={max}
        step={STEP}
        value={value}
        onChange={(e) => onChange?.(notch(Number(e.target.value)))}
        className="slider min-w-0 flex-1"
        style={{ "--at": (value - min) / (max - min) } as CSSProperties}
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Larger"
        tip={false}
        disabled={value >= max - STEP / 2}
        onClick={() => step(STEP)}
        className="-mr-2 shrink-0"
      >
        <span aria-hidden="true" className="text-[25px] font-semibold leading-none">A</span>
      </Button>
    </div>
  );
};
