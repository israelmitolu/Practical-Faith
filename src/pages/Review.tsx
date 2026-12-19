import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { PostBody } from "@/components/PostItem";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useOwnPosts } from "@/hooks/use-posts";
import { useTitle } from "@/hooks/use-title";
import {
  decide,
  readChecksFirstPosts,
  readQueue,
  REASONS,
  setChecksFirstPosts,
  type Review as Item,
} from "@/lib/posts";
import NotFound from "./NotFound";

const failed = () => toast.error("Something went wrong. Please try again.");

const why = ({ reasons, status }: Item) => {
  if (reasons.length === 0) return "First post";
  const labels = [...new Set(reasons)].map(
    (reason) => REASONS.find((r) => r.value === reason)?.label ?? reason
  );
  const times = reasons.length === 1 ? "Reported once" : `Reported ${reasons.length} times`;
  return `${times}: ${labels.join(", ").toLowerCase()}${status === "hidden" ? ". Hidden for now." : ""}`;
};

const ReviewItem = ({ item, onDone }: { item: Item; onDone: () => void }) => {
  const [busy, setBusy] = useState(false);
  const [banning, setBanning] = useState(false);

  const handle = async (decision: "approve" | "remove" | "ban") => {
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
      {banning ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="mr-2">Take down everything from {item.name}, for good?</p>
          <Button
            disabled={busy}
            onClick={() => void handle("ban")}
            className="bg-destructive text-background hover:bg-destructive/90"
          >
            Ban
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setBanning(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void handle("approve")}>
            {item.status === "waiting" ? "Approve" : "Keep it up"}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void handle("remove")}>
            {item.status === "waiting" ? "Refuse" : "Take down"}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => setBanning(true)}>
            Ban {item.name}
          </Button>
        </div>
      )}
    </div>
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
        <p className="font-hand text-2xl leading-snug md:text-[1.75rem]">All caught up.</p>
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
    </div>
  );
};

export default Review;
