import { useLayoutEffect, useRef, useState } from "react";
import { useEdgeFade } from "@/hooks/use-edge-fade";
import { cn } from "@/lib/utils";

/** Narrows a page to some of what's on it. The chosen one's pill slides over to it. */
export const Filters = <Show extends string>({
  options,
  value,
  onChange,
}: {
  options: { show: Show; label: string; count: number }[];
  value: Show;
  onChange: (show: Show) => void;
}) => {
  const buttons = useRef(new Map<Show, HTMLButtonElement>());
  const fade = useEdgeFade<HTMLDivElement>();
  const [pill, setPill] = useState<{ x: number; width: number } | null>(null);
  // Sliding in from nowhere on the first paint would be movement for nothing.
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const button = buttons.current.get(value);
    if (!button) return;
    const measure = () => {
      const next = { x: button.offsetLeft, width: button.offsetWidth };
      setPill((current) =>
        current?.x === next.x && current.width === next.width ? current : next
      );
    };
    measure();
    // Counts change, and fonts load late.
    const watch = new ResizeObserver(measure);
    buttons.current.forEach((each) => watch.observe(each));
    return () => watch.disconnect();
  }, [value]);

  useLayoutEffect(() => {
    if (!pill || settled) return;
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, [pill, settled]);

  // The buttons' own backgrounds sit lowest, the pill over them, and the words on top,
  // so the pill can be seen leaving one button and arriving at the next.
  return (
    <div
      ref={fade}
      role="group"
      aria-label="Show"
      className="strip edge-fade relative isolate -mt-5 mb-10 gap-x-2"
    >
      {pill && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-0 top-1 z-[1] h-11 rounded-full bg-primary",
            settled && "pill-run"
          )}
          style={{ width: pill.width, transform: `translateX(${pill.x}px)` }}
        />
      )}
      {options.map(({ show, label, count }) => {
        const chosen = show === value;
        return (
          <button
            key={show}
            ref={(element) => {
              if (element) buttons.current.set(show, element);
              else buttons.current.delete(show);
            }}
            type="button"
            aria-pressed={chosen}
            onClick={() => onChange(show)}
            className={cn(
              "group h-11 rounded-full bg-accent px-4 font-medium transition-colors",
              !chosen && "hover:bg-accent/60",
              // Until the pill is measured, the chosen one carries its own.
              chosen && !pill && "bg-primary"
            )}
          >
            <span
              className={cn(
                "relative z-[2] inline-block transition-[color,transform] duration-300 group-active:scale-95",
                chosen && "text-primary-foreground"
              )}
            >
              {label}
              <span className={cn("ml-2 tabular-nums", !chosen && "text-muted-foreground")}>
                {count}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
