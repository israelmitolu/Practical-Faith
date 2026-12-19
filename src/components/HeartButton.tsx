import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useAccount } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { heart, type Post } from "@/lib/posts";
import { cn } from "@/lib/utils";

const people = (count: number) => (count === 1 ? "1 heart" : `${count} hearts`);

/** Hearts on their own post, which they can see but not add to. */
export const HeartCount = ({ count }: { count: number }) => (
  <span className="inline-flex items-center gap-1.5 tabular-nums text-muted-foreground">
    <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
    <span aria-hidden="true">{count}</span>
    <span className="sr-only">{people(count)}</span>
  </span>
);

export const HeartButton = ({ post }: { post: Post }) => {
  const { openSignIn } = useApp();
  const { email } = useAccount();
  // Only a tap makes it beat, not scrolling past one that was hearted before.
  const [tapped, setTapped] = useState(false);
  const count = post.hearts ?? 0;

  const handleClick = () => {
    if (!email) return openSignIn();
    setTapped(true);
    heart(post).catch(() => toast.error("Something went wrong. Please try again."));
  };

  return (
    <Button
      variant="ghost"
      aria-pressed={!!post.hearted}
      aria-label={count ? `Heart, ${people(count)}` : "Heart"}
      onClick={handleClick}
      className={cn("min-w-11 gap-1.5 px-2.5 tabular-nums", post.hearted && "text-heart")}
    >
      <Heart
        className={cn(post.hearted && "fill-current", post.hearted && tapped && "heart-beat")}
      />
      {count > 0 && <span className="text-foreground">{count}</span>}
    </Button>
  );
};
