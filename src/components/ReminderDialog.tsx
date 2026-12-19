import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { DEFAULT_TIME, fileLink, googleLink, isTime } from "@/lib/reminder";

const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

const ReminderForm = ({
  time: saved,
  onAdd,
}: {
  time: string;
  onAdd: (time: string) => void;
}) => {
  const [time, setTime] = useState(isTime(saved) ? saved : DEFAULT_TIME);
  const [apple] = useState(isApple);
  const ready = isTime(time);

  const calendars = [
    { name: "Google Calendar", link: googleLink, target: "_blank" },
    { name: apple ? "Apple Calendar" : "another calendar", link: fileLink },
  ];
  if (apple) calendars.reverse();

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="reminder-time" className="mb-2 block">
          Time
        </Label>
        <Input
          id="reminder-time"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="h-14 text-2xl tabular-nums"
        />
      </div>
      <div className="space-y-3">
        {calendars.map(({ name, link, target }, i) => (
          <Button
            key={name}
            size="lg"
            variant={i === 0 ? "default" : "outline"}
            className="w-full"
            disabled={!ready}
            asChild={ready}
          >
            {ready ? (
              <a
                href={link(time)}
                target={target}
                rel="noreferrer"
                onClick={(e) => {
                  if (navigator.onLine) return onAdd(time);
                  e.preventDefault();
                  toast.error("You're offline. Try again when you're connected.");
                }}
              >
                Add to {name}
              </a>
            ) : (
              `Add to ${name}`
            )}
          </Button>
        ))}
      </div>
    </div>
  );
};

export const ReminderDialog = ({
  open,
  onOpenChange,
  time,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What was chosen last time, or "". */
  time: string;
  onAdd: (time: string) => void;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
      <DialogHeader>
        <DialogTitle>Daily reminder</DialogTitle>
      </DialogHeader>
      <ReminderForm time={time} onAdd={onAdd} />
    </DialogContent>
  </Dialog>
);
