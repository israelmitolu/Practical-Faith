import { useState, type MouseEvent } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useAccount } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { heartBurst } from "@/lib/celebrate";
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

export const HeartButton = ({
  count,
  hearted,
  onHeart,
}: {
  count: number;
  hearted: boolean;
  onHeart: () => Promise<void>;
}) => {
  const { openSignIn } = useApp();
  const { email } = useAccount();
  // Only a tap makes it beat, not scrolling past one that was hearted before.
  const [tapped, setTapped] = useState(false);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (!email) return openSignIn("Sign in to give a heart.");
    setTapped(true);
    if (!hearted) {
      const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
      // From the heart itself, which sits at the start of the button.
      heartBurst({ x: left + Math.min(width / 2, 22), y: top + height / 2 });
    }
    onHeart().catch(() => toast.error("Something went wrong. Please try again."));
  };

  return (
    <Button
      variant="ghost"
      aria-pressed={hearted}
      aria-label={count ? `Heart, ${people(count)}` : "Heart"}
      onClick={handleClick}
      className={cn("min-w-11 gap-1.5 px-2.5 tabular-nums", hearted && "text-heart")}
    >
      <Heart
        className={cn(hearted && "fill-current", hearted && tapped && "heart-beat")}
      />
      {count > 0 && (
        // Keyed so a tap that changes it rolls the new number in.
        <span key={tapped ? count : undefined} className={cn("text-foreground", tapped && "count-roll")}>
          {count}
        </span>
      )}
    </Button>
  );
};
