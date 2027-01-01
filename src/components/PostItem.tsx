import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Ban, Ellipsis, Flag, Lock, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "@/components/Avatar";
import { HeartButton, HeartCount } from "@/components/HeartButton";
import { RichText } from "@/components/RichText";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/sonner";
import { useAccount } from "@/hooks/use-account";
import { useApp } from "@/hooks/use-app";
import { categoriesOf } from "@/lib/data";
import { timeAgo } from "@/lib/date";
import {
  asConfession,
  block,
  heartPost,
  ownPosts,
  REASONS,
  report,
  setPublic,
  unblock,
  type Post,
} from "@/lib/posts";
import { cn } from "@/lib/utils";

const failed = () => toast.error("Something went wrong. Please try again.");

/** Who wrote it, when, and what it says. Shared with the review page. */
export const PostBody = ({
  post,
  children,
}: {
  post: Omit<Post, "mine">;
  /** What can be done with it. */
  children?: ReactNode;
}) => {
  const confession = asConfession({ ...post, mine: false });
  const words = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  useLayoutEffect(() => {
    const { scrollHeight, clientHeight } = words.current!;
    if (!open) setLong(scrollHeight > clientHeight + 4);
  }, [post.body, open]);

  return (
    <article className="border-t pt-6">
      <div className="flex items-center gap-3">
        <Avatar avatar={post.avatar || post.name} />
        <div className="min-w-0 leading-tight">
          <p className="truncate font-semibold">{post.name}</p>
          <time dateTime={post.created_at} className="text-sm text-muted-foreground">
            {timeAgo(new Date(post.created_at))}
          </time>
        </div>
      </div>
      <div
        ref={words}
        className={cn("mt-4", !open && "max-h-[22rem] overflow-hidden", long && !open && "fade-out")}
      >
        <RichText
          confession={confession}
          className="text-pretty break-words font-scripture text-lg leading-relaxed md:text-[1.375rem] md:leading-relaxed"
        />
      </div>
      {long && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1 flex h-11 items-center rounded-md font-medium underline underline-offset-4 decoration-input hover:decoration-foreground"
        >
          Read more
        </button>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
        <ul className="flex flex-wrap gap-x-3 text-sm">
          {categoriesOf(confession).map(({ value, label }) => (
            <li key={value}>
              <Link to={`/explore/${value}`} className="inline-block rounded-sm py-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="-mr-2 ml-auto flex shrink-0">{children}</div>
      </div>
    </article>
  );
};

const ReportDialog = ({
  post,
  open,
  onOpenChange,
}: {
  post: Post;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [busy, setBusy] = useState(false);
  const send = async (why: string) => {
    setBusy(true);
    try {
      await report(post, why);
      toast("Reported");
    } catch {
      failed();
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Report this post</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          {REASONS.map(({ value, label }) => (
            <Button
              key={value}
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={() => void send(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const PostItem = ({ post }: { post: Post }) => {
  const { own, openWrite, openSignIn } = useApp();
  const { email } = useAccount();
  const [reporting, setReporting] = useState(false);

  const handleBlock = async () => {
    try {
      await block(post);
      toast(`You won't see ${post.name} again`, {
        action: { label: "Undo", onClick: () => void unblock(post).catch(failed) },
      });
    } catch {
      failed();
    }
  };

  const mine = () => {
    const [id] =
      Object.entries(ownPosts.get().posts).find(([, { id }]) => id === post.id) ?? [];
    return own.confessions.find((c) => c.id === id);
  };
  const handleEdit = () => {
    const confession = mine();
    if (confession) openWrite(confession);
  };
  const handlePrivate = () => {
    const confession = mine();
    if (!confession) return;
    setPublic(confession.id, false);
    toast("Only you can see it now", {
      action: { label: "Undo", onClick: () => setPublic(confession.id, true) },
    });
  };

  return (
    <PostBody post={post}>
      {post.hearts !== undefined &&
        (post.mine ? (
          post.hearts > 0 && (
            <span className="mr-1 flex items-center px-2">
              <HeartCount count={post.hearts} />
            </span>
          )
        ) : (
          <HeartButton
            count={post.hearts}
            hearted={!!post.hearted}
            onHeart={() => heartPost(post)}
          />
        ))}
      <ShareActions confession={asConfession(post)} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="More">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {post.mine ? (
            <>
              <DropdownMenuItem onClick={handleEdit}>
                <Pencil />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handlePrivate}>
                <Lock />
                Make private
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem
                onClick={() =>
                  email ? setReporting(true) : openSignIn("Sign in to report a post.")
                }
              >
                <Flag />
                Report
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  email ? void handleBlock() : openSignIn(`Sign in to block ${post.name}.`)
                }
              >
                <Ban />
                Block {post.name}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog post={post} open={reporting} onOpenChange={setReporting} />
    </PostBody>
  );
};
