import { useState, type ReactNode } from "react";
import { ChevronDown, RotateCw } from "lucide-react";
import { PostItem } from "@/components/PostItem";
import { AddIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useApp } from "@/hooks/use-app";
import type { useFeed } from "@/hooks/use-posts";

const Waiting = () => (
  <div role="status" aria-label="Loading" className="space-y-12">
    {[0, 1, 2].map((i) => (
      <div key={i} className="animate-pulse space-y-4 motion-reduce:animate-none">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-accent" />
          <div className="h-4 w-32 rounded bg-accent" />
        </div>
        <div className="h-5 w-full rounded bg-accent" />
        <div className="h-5 w-2/3 rounded bg-accent" />
      </div>
    ))}
  </div>
);

/** What people have shared, newest first. */
export const Feed = ({
  state,
  posts,
  done,
  feed,
  invitation = "Who could you encourage today?",
}: ReturnType<typeof useFeed> & {
  /** For when there's nothing yet. */
  invitation?: ReactNode;
}) => {
  const { openWrite } = useApp();
  const [busy, setBusy] = useState(false);

  const handleMore = async () => {
    setBusy(true);
    if (!(await feed.loadOlder())) toast.error("Couldn't load more. Please try again.");
    setBusy(false);
  };

  if (state === "loading") return <Waiting />;
  if (state === "failed") {
    return (
      <div>
        <p className="text-lg">Couldn't load posts.</p>
        <Button variant="outline" className="mt-4" onClick={() => void feed.refresh()}>
          <RotateCw />
          Try again
        </Button>
      </div>
    );
  }
  if (posts.length === 0) {
    return (
      <div>
        <p className="font-hand text-xl leading-snug md:text-[1.75rem]">
          {invitation}
        </p>
        <Button size="lg" className="mt-5" onClick={() => openWrite()}>
          <AddIcon />
          Write something
        </Button>
      </div>
    );
  }
  return (
    <>
      <ul className="space-y-9">
        {posts.map((post) => (
          <li key={post.id}>
            <PostItem post={post} />
          </li>
        ))}
      </ul>
      {!done && (
        <Button variant="outline" size="lg" className="mt-10" disabled={busy} onClick={handleMore}>
          <ChevronDown />
          Show more
        </Button>
      )}
    </>
  );
};
