import { useEffect, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { HOME } from "@/lib/address";
import { drawShareImage, SHAPES, type Shape } from "@/lib/share-image";
import type { Confession } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Drawn {
  shape: Shape;
  file: File;
  url: string;
}

const ShareImage = ({ confession }: { confession: Confession }) => {
  const [shape, setShape] = useState<Shape>("post");
  const [drawn, setDrawn] = useState<Drawn | null>(null);

  // Drawn ahead of time: phones only open the share sheet straight after a tap.
  useEffect(() => {
    let url = "";
    let left = false;
    drawShareImage(confession, shape)
      .then((blob) => {
        if (left) return;
        url = URL.createObjectURL(blob);
        const file = new File([blob], "practical-faith.png", { type: blob.type });
        setDrawn({ shape, file, url });
      })
      .catch(() => toast.error("Couldn't make the image. Please try again."));
    return () => {
      left = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [confession, shape]);

  const ready = drawn?.shape === shape ? drawn : null;
  const canShare = !!ready && !!navigator.canShare?.({ files: [ready.file] });

  const share = async () => {
    if (!ready) return;
    try {
      await navigator.share({ files: [ready.file], text: HOME });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn't share. Please try saving it instead.");
    }
  };

  const { width, height } = SHAPES[shape];

  return (
    <div className="space-y-5">
      <div className="flex h-[min(24rem,46dvh)] items-center justify-center">
        <div
          className="h-full max-w-full overflow-hidden rounded-xl bg-background shadow-lg ring-1 ring-foreground/10"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {ready && (
            <img src={ready.url} alt={confession.text} className="h-full w-full" />
          )}
        </div>
      </div>
      <div role="group" aria-label="Shape" className="flex justify-center gap-1">
        {(Object.keys(SHAPES) as Shape[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === shape}
            onClick={() => setShape(key)}
            className={cn(
              "h-11 rounded-full px-5 font-medium",
              key === shape ? "bg-foreground/10" : "text-muted-foreground"
            )}
          >
            {SHAPES[key].label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {canShare && (
          <Button size="lg" className="flex-1" onClick={share}>
            Share
          </Button>
        )}
        <Button
          size="lg"
          variant={canShare ? "outline" : "default"}
          className="flex-1"
          disabled={!ready}
          asChild={!!ready}
        >
          {ready ? (
            <a href={ready.url} download={ready.file.name}>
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

export const ShareImageDialog = ({
  open,
  onOpenChange,
  confession,
  returnTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confession: Confession;
  /** What to focus afterwards. The menu item that opened this is gone by then. */
  returnTo: RefObject<HTMLElement>;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      aria-describedby={undefined}
      className="sm:max-w-md"
      onCloseAutoFocus={(e) => {
        e.preventDefault();
        returnTo.current?.focus();
      }}
    >
      <DialogHeader>
        <DialogTitle>Share as image</DialogTitle>
      </DialogHeader>
      <ShareImage confession={confession} />
    </DialogContent>
  </Dialog>
);
