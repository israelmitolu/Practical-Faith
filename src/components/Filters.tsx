import { cn } from "@/lib/utils";

/** Narrows a page to some of what's on it. */
export const Filters = <Show extends string>({
  options,
  value,
  onChange,
}: {
  options: { show: Show; label: string; count: number }[];
  value: Show;
  onChange: (show: Show) => void;
}) => (
  <div role="group" aria-label="Show" className="strip -mt-5 mb-10 gap-x-2">
    {options.map(({ show, label, count }) => (
      <button
        key={show}
        type="button"
        aria-pressed={show === value}
        onClick={() => onChange(show)}
        className={cn(
          "h-11 rounded-full px-4 font-medium transition-colors",
          show === value ? "bg-primary text-primary-foreground" : "bg-accent hover:bg-accent/60"
        )}
      >
        {label}
        <span className={cn("ml-2 tabular-nums", show !== value && "text-muted-foreground")}>
          {count}
        </span>
      </button>
    ))}
  </div>
);
