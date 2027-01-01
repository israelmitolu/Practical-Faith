import { useId, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* Small ways of choosing: one of a few, on or off, and a step more or less. */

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
  on,
  onChange,
}: {
  label: string;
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
    {label}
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

/** One step smaller or larger through a list of sizes. */
export const Stepper = ({
  label,
  sizes,
  value,
  onChange,
}: {
  label: string;
  sizes: readonly number[];
  value: number;
  onChange: (value: number) => void;
}) => {
  const at = Math.max(0, sizes.indexOf(value));
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label="Smaller"
        tip={false}
        disabled={at === 0}
        onClick={() => onChange(sizes[at - 1])}
      >
        <Minus />
      </Button>
      <span aria-live="polite" className="w-14 text-center font-medium tabular-nums">
        {Math.round(value * 100)}%
      </span>
      <Button
        variant="outline"
        size="icon"
        aria-label="Larger"
        tip={false}
        disabled={at === sizes.length - 1}
        onClick={() => onChange(sizes[at + 1])}
      >
        <Plus />
      </Button>
    </div>
  );
};
