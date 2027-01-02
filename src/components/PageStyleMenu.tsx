import { Segments, SizeSlider, Switch } from "@/components/ui/choice";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LEADINGS, PAGE_RANGE, type PageStyle } from "@/lib/display";

/** How the page of the Bible is set, for reading it comfortably. */
export const PageStyleMenu = ({
  style,
  onChange,
}: {
  style: PageStyle;
  onChange: (style: PageStyle) => void;
}) => {
  const set = (change: Partial<PageStyle>) => onChange({ ...style, ...change });
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Text settings">
          <span aria-hidden="true" className="font-scripture text-xl leading-none">
            Aa
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="space-y-4">
        <div>
          <p className="flex justify-between gap-4">
            Text size
            <span className="tabular-nums text-muted-foreground">{Math.round(style.size * 100)}%</span>
          </p>
          <SizeSlider label="Text size" range={PAGE_RANGE} value={style.size} onChange={(size) => set({ size })} />
        </div>
        <Segments
          label="Letters"
          options={[
            { id: "serif", label: <span className="font-scripture">Serif</span> },
            { id: "sans", label: "Sans" },
          ]}
          value={style.sans ? "sans" : "serif"}
          onChange={(id) => set({ sans: id === "sans" })}
        />
        <Segments
          label="Space between lines"
          options={LEADINGS}
          value={style.leading}
          onChange={(leading) => set({ leading })}
        />
        <div>
          <Switch
            label="Each verse on its own line"
            on={style.listed}
            onChange={(listed) => set({ listed })}
          />
          <Switch
            label="Headings and footnotes"
            on={style.extras}
            onChange={(extras) => set({ extras })}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};
