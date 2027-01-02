import { useRef, type PointerEvent, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Let go this far down, or flicked this fast, it closes. */
const FAR = 110;
const FAST = 0.6;

/**
 * More about something on the page: up from the bottom of a phone, where a thumb can pull it
 * back down, and down the side of anything wider, so that the page can still be seen.
 */
export const Sheet = ({
  open,
  onClose,
  title,
  children,
  className,
  onCloseAutoFocus,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  className?: string;
  onCloseAutoFocus?: (e: Event) => void;
}) => {
  const sheet = useRef<HTMLDivElement>(null);
  const grip = useRef<{ y: number; at: number; time: number; speed: number } | null>(null);

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    // Beside the page, there's nowhere to pull it.
    if (matchMedia("(min-width: 768px)").matches) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { y: e.clientY, at: 0, time: e.timeStamp, speed: 0 };
    sheet.current!.style.transition = "none";
  };
  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const held = grip.current;
    if (!held) return;
    const at = Math.max(0, e.clientY - held.y);
    const time = e.timeStamp - held.time;
    if (time > 0) held.speed = (at - held.at) / time;
    Object.assign(held, { at, time: e.timeStamp });
    sheet.current!.style.translate = `0 ${at}px`;
  };
  const handleUp = () => {
    const held = grip.current;
    grip.current = null;
    if (!held || !sheet.current) return;
    if (held.at > FAR || held.speed > FAST) return onClose();
    sheet.current.style.transition = "translate 260ms cubic-bezier(0.3, 0.9, 0.3, 1)";
    sheet.current.style.translate = "";
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogOverlay className="md:bg-black/15" />
        <DialogPrimitive.Content
          ref={sheet}
          aria-describedby={undefined}
          onCloseAutoFocus={onCloseAutoFocus}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-[1.75rem] bg-background shadow-2xl ring-1 ring-foreground/5 duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
            "md:inset-x-auto md:bottom-4 md:right-4 md:top-4 md:h-auto md:w-[432px] md:rounded-[1.75rem] md:data-[state=closed]:slide-out-to-bottom-0 md:data-[state=closed]:slide-out-to-right md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=open]:slide-in-from-right",
            className
          )}
        >
          <div
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={handleUp}
            onPointerCancel={handleUp}
            className="shrink-0 touch-none px-5 pt-3 md:touch-auto md:px-6 md:pt-5"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-foreground/20 md:hidden"
            />
            <div className="flex min-h-11 items-center justify-between gap-3">
              <DialogPrimitive.Title asChild>
                <div className="min-w-0 text-xl font-semibold tracking-[-0.012em]">{title}</div>
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="Close"
                className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
};
