import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAsked, subscribeToAsked, type Question } from "@/lib/confirm";
import { cn } from "@/lib/utils";

/** Whatever `confirm` is asking. There's one, in App. */
export const ConfirmDialog = () => {
  // Not useSyncExternalStore: with the state below set while rendering, React 18 loses
  // track of the question and misses it going away.
  const [asked, setAsked] = useState(getAsked);
  useEffect(() => subscribeToAsked(() => setAsked(getAsked())), []);
  // Kept while it closes, so the words don't go before the dialog does.
  const [shown, setShown] = useState<Question | null>(asked);
  /** Going ahead waits until it has closed, so what happens next is in plain view. */
  const [goingAhead, setGoingAhead] = useState(false);
  if (asked && asked !== shown) {
    setShown(asked);
    setGoingAhead(false);
  }

  return (
    <Dialog
      open={!!asked && !goingAhead}
      onOpenChange={(open) => {
        if (!open && !goingAhead) asked?.answer(false);
      }}
    >
      <DialogContent
        className="sm:max-w-sm"
        {...(!shown?.description && { "aria-describedby": undefined })}
        onCloseAutoFocus={() => {
          if (!goingAhead) return;
          setGoingAhead(false);
          asked?.answer(true);
        }}
      >
        <DialogHeader>
          <DialogTitle>{shown?.title}</DialogTitle>
          {shown?.description && <DialogDescription>{shown.description}</DialogDescription>}
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" size="lg" onClick={() => asked?.answer(false)}>
            {shown?.no ?? "Cancel"}
          </Button>
          <Button
            size="lg"
            onClick={() => setGoingAhead(true)}
            className={cn(
              shown?.destructive && "bg-destructive text-background hover:bg-destructive/90"
            )}
          >
            {shown?.yes}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
