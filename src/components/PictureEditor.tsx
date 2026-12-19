import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ImagePlus,
  Shuffle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { HOME } from "@/lib/address";
import { seedFrom } from "@/lib/marker";
import {
  designFor,
  FONTS,
  INKS,
  SHAPES,
  SIZE,
  type Align,
  type Design,
  type Font,
  type FontId,
  type InkId,
  type Place,
  type Shape,
} from "@/lib/picture/design";
import { drawPicture, toFile } from "@/lib/picture/draw";
import { pictures, pictureUrl } from "@/lib/picture/pictures";
import { plain } from "@/lib/rich-text";
import type { Confession } from "@/lib/types";
import { cn } from "@/lib/utils";

const entries = <K extends string, V>(of: Record<K, V>) => Object.entries(of) as [K, V][];

const PLACES: [Place, string, ReactNode][] = [
  ["top", "Top", <AlignVerticalJustifyStart key="top" />],
  ["middle", "Middle", <AlignVerticalJustifyCenter key="middle" />],
  ["bottom", "Bottom", <AlignVerticalJustifyEnd key="bottom" />],
];
const ALIGNS: [Align, string, ReactNode][] = [
  ["left", "Left", <AlignLeft key="left" />],
  ["center", "Centre", <AlignCenter key="center" />],
];

/** A row of choices where one is pressed. */
const Choices = <T extends string>({
  label,
  options,
  value,
  onChange,
  text,
}: {
  label: string;
  options: [T, string, ReactNode?][];
  value: T;
  onChange: (value: T) => void;
  /** Show the words, not a picture of them. */
  text?: boolean;
}) => (
  <div role="group" aria-label={label} className="flex gap-0.5 rounded-full bg-foreground/5 p-1">
    {options.map(([key, name, icon]) => (
      <button
        key={key}
        type="button"
        aria-pressed={key === value}
        aria-label={text ? undefined : name}
        onClick={() => onChange(key)}
        className={cn(
          "flex h-9 items-center justify-center rounded-full font-medium [&_svg]:size-5",
          text ? "px-3.5" : "w-10",
          key === value ? "bg-surface shadow-sm" : "text-muted-foreground"
        )}
      >
        {icon ?? name}
      </button>
    ))}
  </div>
);

const PictureEditor = ({
  confession,
  design: initial,
}: {
  confession: Confession;
  design?: Design;
}) => {
  const [number, setNumber] = useState(() => seedFrom(confession.id));
  const [design, setDesign] = useState(() => initial ?? designFor(number));
  const [shape, setShape] = useState<Shape>("post");
  const [tab, setTab] = useState<"picture" | "words">("picture");
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [made, setMade] = useState<{ file: File; url: string } | null>(null);
  const [ready, setReady] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  const change = (part: Partial<Design>) => setDesign((current) => ({ ...current, ...part }));

  // The file is made ahead of time: phones only open the share sheet straight after a tap.
  useEffect(() => {
    let left = false;
    let url = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    setReady(false);
    drawPicture({ confession, design, shape, photo })
      .then((canvas) => {
        if (left) return;
        canvas.className = "h-full w-full";
        canvas.setAttribute("aria-hidden", "true");
        preview.current?.replaceChildren(canvas);
        // Not for every step of the size slider.
        timer = setTimeout(async () => {
          const file = await toFile(canvas, design.background);
          if (left) return;
          url = URL.createObjectURL(file);
          setMade({ file, url });
          setReady(true);
        }, 160);
      })
      .catch(() => toast.error("Couldn't make the picture. Please try again."));
    return () => {
      left = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [confession, design, shape, photo]);

  // Brings the chosen picture into view, at first and after a shuffle.
  useEffect(() => {
    const row = strip.current;
    const chosen = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!row || !chosen) return;
    row.scrollTo({ left: chosen.offsetLeft - row.clientWidth / 2 + chosen.offsetWidth / 2 });
  }, [number, tab]);

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    try {
      const whole = await createImageBitmap(file);
      const scale = Math.min(1, 2400 / Math.max(whole.width, whole.height));
      const bitmap =
        scale === 1
          ? whole
          : await createImageBitmap(whole, {
              resizeWidth: Math.round(whole.width * scale),
              resizeHeight: Math.round(whole.height * scale),
              resizeQuality: "high",
            });
      setPhoto(bitmap);
      change({ background: "own" });
    } catch {
      toast.error("That photo can't be opened. Please try another.");
    }
  };

  const shuffle = () => {
    let next = number;
    while (next % pictures.length === number % pictures.length) {
      next = Math.floor(Math.random() * 10_000);
    }
    setNumber(next);
    setDesign(designFor(next));
  };

  const share = async () => {
    if (!made) return;
    try {
      await navigator.share({ files: [made.file], text: HOME });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn't share. Please try saving it instead.");
    }
  };

  const canShare = !!made && !!navigator.canShare?.({ files: [made.file] });
  const { width, height } = SHAPES[shape];
  const credit = pictures.find((p) => p.id === design.background);
  const thumb =
    "relative h-[6.5rem] w-[4.4rem] shrink-0 overflow-hidden rounded-lg bg-accent aria-pressed:ring-[3px] aria-pressed:ring-ring aria-pressed:ring-offset-2 aria-pressed:ring-offset-background";
  const tool =
    "flex h-12 w-12 items-center justify-center rounded-xl bg-foreground/5 hover:bg-foreground/10 aria-pressed:bg-primary aria-pressed:text-primary-foreground [&_svg]:size-5";

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex h-[clamp(12rem,calc(92dvh-25.5rem),24rem)] items-center justify-center">
        <div
          ref={preview}
          role="img"
          aria-label={plain(confession.text)}
          className="h-full max-w-full overflow-hidden rounded-xl bg-accent shadow-lg ring-1 ring-foreground/10"
          style={{ aspectRatio: `${width} / ${height}` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Choices
          label="What to change"
          text
          value={tab}
          onChange={setTab}
          options={[
            ["picture", "Picture"],
            ["words", "Words"],
          ]}
        />
        <Choices
          label="Shape"
          text
          value={shape}
          onChange={setShape}
          options={entries(SHAPES).map(([key, { label }]) => [key, label])}
        />
      </div>

      <div className="h-[9.5rem]">
        {tab === "picture" ? (
          <>
            <div className="flex gap-3">
              <div className="flex shrink-0 flex-col justify-between py-1.5">
                <button type="button" aria-label="Surprise me" onClick={shuffle} className={tool}>
                  <Shuffle />
                </button>
                <button
                  type="button"
                  aria-label="Your photo"
                  aria-pressed={design.background === "own"}
                  onClick={() => picker.current?.click()}
                  className={tool}
                >
                  <ImagePlus />
                </button>
                <input
                  ref={picker}
                  type="file"
                  accept="image/*"
                  aria-label="Choose a photo"
                  tabIndex={-1}
                  className="sr-only"
                  onChange={(e) => {
                    void handlePhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
              <div
                ref={strip}
                role="group"
                aria-label="Pictures"
                className="relative -mr-6 flex gap-2.5 overflow-x-auto py-1.5 pl-1.5 pr-6 [scrollbar-width:none]"
              >
                <button
                  type="button"
                  aria-label="Marker on paper"
                  aria-pressed={design.background === "paper"}
                  onClick={() => change({ background: "paper" })}
                  className={cn(thumb, "flex items-center justify-center bg-background")}
                >
                  <span className="bg-[var(--mark-faith)] px-1.5 font-confession text-xl">
                    Aa
                  </span>
                </button>
                {pictures.map(({ id, title, ink, place }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={title}
                    aria-pressed={design.background === id}
                    onClick={() => change({ background: id, ink, place })}
                    className={thumb}
                  >
                    <img
                      src={pictureUrl(id, 70)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2.5 truncate text-sm text-muted-foreground">
              {credit && `${credit.title}, by ${credit.by}`}
            </p>
          </>
        ) : (
          <div className="space-y-2.5">
            <div
              ref={strip}
              role="group"
              aria-label="Font"
              className="relative -mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none]"
            >
              {(Object.entries(FONTS) as [FontId, Font][]).map(([id, font]) => (
                <button
                  key={id}
                  type="button"
                  aria-label={font.label}
                  aria-pressed={design.font === id}
                  onClick={() => change({ font: id })}
                  style={{ font: `${font.style} 1.5rem "${font.family}"` }}
                  className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg bg-foreground/5 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {font.capitals ? "AA" : "Aa"}
                </button>
              ))}
            </div>
            <div className="flex justify-between gap-2">
              <Choices
                label="Where the words go"
                options={PLACES}
                value={design.place}
                onChange={(place) => change({ place })}
              />
              <Choices
                label="Alignment"
                options={ALIGNS}
                value={design.align}
                onChange={(align) => change({ align })}
              />
            </div>
            <div className="flex items-center gap-5">
              <input
                type="range"
                aria-label="Size"
                min={SIZE.min}
                max={SIZE.max}
                step={0.02}
                value={design.size}
                onChange={(e) => change({ size: Number(e.target.value) })}
                className="h-11 min-w-0 flex-1 accent-primary"
              />
              {design.background !== "paper" && (
                <div role="group" aria-label="Colour" className="-mr-1.5 flex">
                  {entries(INKS).map(([id, { label, rgb }]: [InkId, (typeof INKS)[InkId]]) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={label}
                      aria-pressed={design.ink === id}
                      onClick={() => change({ ink: id })}
                      className="group flex h-11 w-10 items-center justify-center rounded-full"
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-foreground/25 group-aria-pressed:ring-[3px] group-aria-pressed:ring-ring group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-background"
                        style={{ background: `rgb(${rgb.join(" ")})` }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        {canShare && (
          <Button size="lg" className="flex-1" disabled={!ready} onClick={share}>
            Share
          </Button>
        )}
        <Button
          size="lg"
          variant={canShare ? "outline" : "default"}
          className="flex-1"
          disabled={!ready}
          asChild={ready}
        >
          {ready && made ? (
            <a href={made.url} download={made.file.name}>
              Save
            </a>
          ) : (
            "Save"
          )}
        </Button>
      </div>
    </div>
  );
};

export default PictureEditor;
