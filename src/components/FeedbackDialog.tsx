import { useEffect, useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useAccount } from "@/hooks/use-account";
import { LONGEST, sendFeedback, thisDevice } from "@/lib/feedback";
import { NotSetUp } from "@/lib/remote";

/** What went wrong, in a word the person can act on. */
const explain = (error: unknown) => {
  if (!navigator.onLine) return "You're offline. Try again when you're connected.";
  if (error instanceof NotSetUp) return "Feedback can't be sent just yet. Please try again later.";
  if ((error as { message?: string })?.message === "too_many") {
    return "That's a lot for one day. Please send the rest tomorrow.";
  }
  return "Couldn't send it. Check your connection and try again.";
};

export const FeedbackDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const { email } = useAccount();
  // Kept if the dialog is closed by accident, and cleared once it's sent.
  const [message, setMessage] = useState("");
  const [replyTo, setReplyTo] = useState(email ?? "");
  const [sending, setSending] = useState(false);

  // Signing in or out changes where a reply would go, unless they've typed another.
  const lastEmail = useRef(email ?? "");
  useEffect(() => {
    const next = email ?? "";
    setReplyTo((current) => (current === lastEmail.current ? next : current));
    lastEmail.current = next;
  }, [email]);

  // Worked out each time it opens: the app may have been installed since.
  const device = useMemo(() => (open ? thisDevice() : ""), [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sending) return;
    if (!navigator.onLine) return void toast.error(explain(null));
    setSending(true);
    try {
      await sendFeedback(message.trim(), replyTo.trim());
      setMessage("");
      onOpenChange(false);
      toast.success("Sent. Thank you!");
    } catch (error) {
      toast.error(explain(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send feedback</DialogTitle>
          <DialogDescription>
            Something not working, an idea, or a confession you'd love to see in the app? Tell us.
            Only we read it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="min-w-0 space-y-5">
          <div>
            <Label htmlFor="feedback-message" className="mb-2 block">
              Your feedback
            </Label>
            <textarea
              id="feedback-message"
              rows={5}
              required
              maxLength={LONGEST}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="block w-full resize-y rounded-xl border border-input bg-surface px-4 py-3 text-base"
            />
            {message.length > LONGEST - 200 && (
              <p className="mt-1.5 text-sm tabular-nums text-muted-foreground" aria-live="polite">
                {LONGEST - message.length} characters left
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="feedback-reply" className="mb-2 block">
              Email, if you'd like a reply
            </Label>
            <Input
              id="feedback-reply"
              type="email"
              autoComplete="email"
              maxLength={200}
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              className="h-11"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            We'll also see the page you're on and your kind of device ({device}), to help us fix
            things.
          </p>
          <Button type="submit" size="lg" className="w-full" disabled={sending || !message.trim()}>
            <Send />
            {sending ? "Sending…" : "Send"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
