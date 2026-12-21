import { useCallback, useEffect, useId, useRef, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { PostBody } from "@/components/PostItem";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { useOwnPosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import { confirm } from "@/lib/confirm";
import { timeAgo } from "@/lib/date";
import { markFeedbackDone, readFeedback, type Feedback } from "@/lib/feedback";
import {
  decide,
  readChecksFirstPosts,
  readQueue,
  REASONS,
  setChecksFirstPosts,
  type Decision,
  type Review as Item,
} from "@/lib/posts";
import { NotSetUp } from "@/lib/remote";
import NotFound from "./NotFound";

const failed = () => toast.error("Something went wrong. Please try again.");

/** Somewhere to start from. Whatever is sent can be changed first. */
const NOTES = [
  {
    label: "Personal details",
    note: "Please take out personal details, like a phone number, an address or someone's full name. Then we can post it.",
  },
  {
    label: "Advert or money",
    note: "This reads like an advert or a request for money, and we can't post those. If there's a word in it to encourage someone, share just that.",
  },
  {
    label: "Could hurt someone",
    note: "Some of this could hurt the person reading it. Could you say it in a way that builds them up?",
  },
  {
    label: "Check the scripture",
    note: "The scripture doesn't seem to match what's written. Please check the reference and try again.",
  },
  {
    label: "Someone else's words",
    note: "This looks like someone else's writing. We'd love to read it in your own words.",
  },
];
const LONGEST = 500;

const why = ({ reasons, status, note }: Item) => {
  if (reasons.length === 0) return note ? "Posted again" : "First post";
  const labels = [...new Set(reasons)].map(
    (reason) => REASONS.find((r) => r.value === reason)?.label ?? reason
  );
  const times = reasons.length === 1 ? "Reported once" : `Reported ${reasons.length} times`;
  return `${times}: ${labels.join(", ").toLowerCase()}${status === "hidden" ? ". Hidden for now." : ""}`;
};

const SendBack = ({
  name,
  busy,
  onSend,
  onCancel,
}: {
  name: string;
  busy: boolean;
  onSend: (reason: string) => void;
  onCancel: () => void;
}) => {
  const [reason, setReason] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  return (
    <form
      className="mt-4 rounded-2xl bg-accent p-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSend(reason);
      }}
    >
      <Label htmlFor={id} className="block">
        What should {name} change?
      </Label>
      <div className="mt-3 flex flex-wrap gap-2">
        {NOTES.map(({ label, note }) => (
          <button
            key={label}
            type="button"
            aria-pressed={reason === note}
            onClick={() => {
              setReason(note);
              box.current?.focus();
            }}
            className="h-10 rounded-full border border-input px-3.5 text-sm font-medium hover:bg-surface aria-pressed:border-primary aria-pressed:bg-surface"
          >
            {label}
          </button>
        ))}
      </div>
      <textarea
        ref={box}
        id={id}
        rows={4}
        maxLength={LONGEST}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="mt-3 block w-full resize-y rounded-xl border border-input bg-surface px-4 py-3 text-base"
      />
      <div className="mt-3 flex gap-2">
        <Button type="submit" disabled={busy || !reason.trim()}>
          Send back
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

const ReviewItem = ({ item, onDone }: { item: Item; onDone: () => void }) => {
  const [busy, setBusy] = useState(false);
  const [doing, setDoing] = useState<"return" | "ban" | null>(null);

  const handle = async (decision: Decision) => {
    setBusy(true);
    try {
      await decide(item, decision);
      onDone();
    } catch {
      failed();
      setBusy(false);
    }
  };

  return (
    <div>
      <PostBody post={item} />
      <p className="mt-2 font-medium">{why(item)}</p>
      {item.note && (
        <p className="mt-1 break-words text-muted-foreground">You wrote: “{item.note}”</p>
      )}
      {doing === "ban" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="mr-2">Take down everything from {item.name}, for good?</p>
          <Button
            disabled={busy}
            onClick={() => void handle({ decision: "ban" })}
            className="bg-destructive text-background hover:bg-destructive/90"
          >
            Ban
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setDoing(null)}>
            Cancel
          </Button>
        </div>
      ) : doing === "return" ? (
        <SendBack
          name={item.name}
          busy={busy}
          onSend={(reason) => void handle({ decision: "return", reason })}
          onCancel={() => setDoing(null)}
        />
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void handle({ decision: "approve" })}>
            {item.status === "waiting" ? "Approve" : "Keep it up"}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => setDoing("return")}>
            Send back
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setDoing("ban")}>
            Ban {item.name}
          </Button>
        </div>
      )}
    </div>
  );
};

const looksLikeEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

const FeedbackItem = ({ item, onDone }: { item: Feedback; onDone: () => void }) => {
  const [busy, setBusy] = useState(false);
  const from = item.name || "Someone without an account";
  const sent = new Date(item.created_at);
  const when = timeAgo(sent) || sent.toLocaleDateString("en-GB");

  const handleDone = async () => {
    const sure = await confirm({
      title: "Mark it done?",
      description: "It's deleted, so reply first if you're going to.",
      yes: "Done",
    });
    if (!sure) return;
    setBusy(true);
    try {
      await markFeedbackDone(item.id);
      onDone();
    } catch {
      failed();
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">{item.message}</p>
      <p className="mt-2 text-muted-foreground">
        {from}, {when}
        {item.page && <>, on {item.page}</>}
        {item.device && <>, {item.device}</>}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {looksLikeEmail(item.reply_to) && (
          <Button variant="outline" asChild>
            <a
              href={`mailto:${item.reply_to}?subject=${encodeURIComponent("Your Practical Faith feedback")}`}
            >
              Reply to {item.reply_to}
            </a>
          </Button>
        )}
        {item.reply_to && !looksLikeEmail(item.reply_to) && (
          <p className="self-center break-words">Reply to: {item.reply_to}</p>
        )}
        <Button variant="ghost" disabled={busy} onClick={() => void handleDone()}>
          Done
        </Button>
      </div>
    </div>
  );
};

/** What people have sent from the app. Missing until the project has the feedback migration. */
const FeedbackList = () => {
  const [items, setItems] = useState<Feedback[] | null>(null);
  const [off, setOff] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await readFeedback());
    } catch (error) {
      if (error instanceof NotSetUp) setOff(true);
      else failed();
    }
  }, []);

  useEffect(() => void load(), [load]);

  return (
    <section className="mt-20">
      <h2 className="heading mb-7">Feedback</h2>
      {off && (
        <p className="text-muted-foreground">Run the feedback migration to switch this on.</p>
      )}
      {items?.length === 0 && (
        <p className="font-hand text-xl leading-snug md:text-[1.75rem]">Nothing new.</p>
      )}
      <ul className="space-y-12">
        {items?.map((item) => (
          <li key={item.id}>
            <FeedbackItem item={item} onDone={() => void load()} />
          </li>
        ))}
      </ul>
    </section>
  );
};

/** For moderators. The database refuses everyone else, whatever this page shows. */
const Review = () => {
  const { moderator } = useOwnPosts();
  useTitle(moderator ? "Review" : "Page not found");
  const [items, setItems] = useState<Item[] | null>(null);
  const [checks, setChecks] = useState(true);

  const load = useCallback(async () => {
    try {
      const [queue, checked] = await Promise.all([readQueue(), readChecksFirstPosts()]);
      setItems(queue);
      setChecks(checked);
    } catch {
      failed();
    }
  }, []);

  useEffect(() => {
    if (moderator) void load();
  }, [moderator, load]);

  if (!moderator) return <NotFound />;

  const handleChecks = async (checked: boolean) => {
    setChecks(checked);
    try {
      await setChecksFirstPosts(checked);
    } catch {
      setChecks(!checked);
      failed();
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Review" />
      <label className="-mt-4 mb-10 flex min-h-11 cursor-pointer items-center gap-3 text-lg">
        <input
          type="checkbox"
          checked={checks}
          onChange={(e) => void handleChecks(e.target.checked)}
          className="h-5 w-5 accent-primary"
        />
        Check each person's first post
      </label>
      {items?.length === 0 && (
        <p className="font-hand text-xl leading-snug md:text-[1.75rem]">All caught up.</p>
      )}
      <ul className="space-y-12">
        {items?.map((item) => (
          <li key={item.id}>
            <ReviewItem
              item={item}
              // A ban can clear more than this one.
              onDone={() => void load()}
            />
          </li>
        ))}
      </ul>
      <FeedbackList />
    </div>
  );
};

export default Review;
