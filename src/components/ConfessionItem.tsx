import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Mark } from "@/components/Mark";
import { RichText } from "@/components/RichText";
import { Rule } from "@/components/Rule";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-account";
import { useOwnPosts } from "@/hooks/use-posts";
import { categoriesOf } from "@/lib/data";
import { seedFrom } from "@/lib/marker";
import type { PostStatus } from "@/lib/posts";
import { isBuiltIn, type Category, type Confession, type UserConfession } from "@/lib/types";

interface ConfessionItemProps {
  confession: Confession;
  /** A category not worth naming, because the whole page is about it. */
  within?: Category;
  onEdit: (confession: UserConfession) => void;
  onDelete: (confession: UserConfession) => void;
}

const STATUS: Record<PostStatus, string> = {
  live: "Public",
  waiting: "Waiting for approval",
  hidden: "Reported, and hidden until we've looked",
  removed: "Taken down",
};

/** Whether something they wrote is public. Says nothing when it's private. */
const PostState = ({ id }: { id: string }) => {
  const { posts, wanted } = useOwnPosts();
  const { email } = useAccount();
  const text =
    wanted[id] === true
      ? email
        ? "Posts when you're online"
        : "Posts when you sign in"
      : wanted[id] === undefined && posts[id] && STATUS[posts[id].status];
  return text ? <p className="text-muted-foreground">{text}</p> : null;
};

export const ConfessionItem = ({
  confession,
  within,
  onEdit,
  onDelete,
}: ConfessionItemProps) => (
  <article className="flex h-full flex-col">
    <Rule seed={seedFrom(confession.id)} />
    <RichText
      confession={confession}
      className="mb-4 mt-6 text-pretty break-words font-confession text-xl leading-snug md:text-2xl md:leading-snug"
    />
    <div className="mt-auto flex items-end justify-between gap-4">
      <div className="min-w-0 space-y-1 py-1.5 text-sm">
        {isBuiltIn(confession) ? (
          <p className="text-muted-foreground">{confession.scripture}</p>
        ) : (
          <PostState id={confession.id} />
        )}
        <ul className="-ml-1 flex flex-wrap gap-x-3 gap-y-1">
          {categoriesOf(confession).filter((c) => c.value !== within).map(({ value, label }) => (
            <li key={value}>
              <Link
                to={`/explore/${value}`}
                className="group inline-block rounded-sm py-1"
              >
                <Mark category={value}>{label}</Mark>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="-mr-2 flex shrink-0">
        <ShareActions confession={confession} />
        {!isBuiltIn(confession) && (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit"
              onClick={() => onEdit(confession)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete"
              className="text-destructive"
              onClick={() => onDelete(confession)}
            >
              <Trash2 />
            </Button>
          </>
        )}
      </div>
    </div>
  </article>
);
