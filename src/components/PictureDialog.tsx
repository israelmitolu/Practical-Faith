import { lazy, Suspense, type RefObject } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Design } from "@/lib/picture/design";
import type { Confession } from "@/lib/types";

const PictureEditor = lazy(() => import("@/components/PictureEditor"));

export const PictureDialog = ({
  open,
  onOpenChange,
  confession,
  design,
  title,
  returnTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confession: Confession;
  /** What to start from. Left out, the confession gets one of its own. */
  design?: Design;
  /** Goes on the image, over the words. */
  title?: string;
  /** What to focus afterwards. A menu item that opened this is gone by then. */
  returnTo: RefObject<HTMLElement>;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      aria-describedby={undefined}
      className="max-h-[92dvh] gap-4 sm:max-w-md"
      onCloseAutoFocus={(e) => {
        e.preventDefault();
        returnTo.current?.focus();
      }}
    >
      <DialogHeader>
        <DialogTitle>Share image</DialogTitle>
      </DialogHeader>
      <Suspense fallback={<div className="h-[34rem] max-h-[72dvh]" />}>
        <PictureEditor confession={confession} design={design} title={title} />
      </Suspense>
    </DialogContent>
  </Dialog>
);
