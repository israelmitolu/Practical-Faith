import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { HeartCount } from "@/components/HeartButton";
import { Mark } from "@/components/Mark";
import { RichText } from "@/components/RichText";
import { Rule } from "@/components/Rule";
import { ShareActions } from "@/components/ShareActions";
import { VerseHeart } from "@/components/VerseHeart";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-account";
import { useOwnPosts } from "@/hooks/use-posts";
import { parsePassageId, placeOf } from "@/lib/bible";
import { categoriesOf } from "@/lib/data";
import { seedFrom } from "@/lib/marker";
import { keepPrivate, type PostStatus } from "@/lib/posts";
import {
  isBuiltIn,
  sourceOf,
  type Category,
  type Confession,
  type UserConfession,
} from "@/lib/types";

interface ConfessionItemProps {
  confession: Confession;
  /** A category not worth naming, because the whole page is about it. */
  within?: Category;
  onEdit: (confession: UserConfession) => void;
  onDelete: (confession: UserConfession) => void;
  /** For a list of what they've hearted: what taking a heart back does instead. */
  onTakeBack?: (id: string) => void;
}

const STATUS: Record<PostStatus, string> = {
  live: "Public",
  waiting: "Waiting for approval",
  hidden: "Reported, and hidden until we've looked",
  removed: "Taken down",
};

/** Why a post came back, under the words it's about, and what to do about it. */
const ReturnedNote = ({ id, note, onEdit }: { id: string; note: string; onEdit: () => void }) => (
  <div className="mb-3 rounded-2xl bg-accent p-5">
    <p className="font-medium">This needs a change before it's public</p>
    <p className="mt-1.5 whitespace-pre-line break-words font-hand text-lg leading-snug">{note}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <Button onClick={onEdit}>Edit and post again</Button>
      <Button variant="ghost" onClick={() => keepPrivate(id)}>
        Keep it private
      </Button>
    </div>
  </div>
);

/** Whether something they wrote is public. Says nothing when it's private. */
const PostState = ({ id }: { id: string }) => {
  const { posts, wanted } = useOwnPosts();
  const { email } = useAccount();
  const text =
    wanted[id] === true
      ? email
        ? "Posts when you're online"
        : "Posts when you sign in"
      : wanted[id] === undefined &&
        posts[id] &&
        // The note says it.
        !posts[id].note &&
        STATUS[posts[id].status];
  const hearts = posts[id]?.status === "live" && posts[id].hearts;
  return text ? (
    <p className="flex items-center gap-3 text-muted-foreground">
      {text}
      {!!hearts && <HeartCount count={hearts} />}
    </p>
  ) : null;
};

export const ConfessionItem = ({
  confession,
  within,
  onEdit,
  onDelete,
  onTakeBack,
}: ConfessionItemProps) => {
  const { posts, wanted } = useOwnPosts();
  const note = wanted[confession.id] === undefined && posts[confession.id]?.note;
  // Any verse can be looked up, but only the app's own are filed and can be hearted.
  const isPassage = !!parsePassageId(confession.id);
  const place = isBuiltIn(confession) ? placeOf(confession.scripture) : undefined;
  const marks = isPassage ? [] : categoriesOf(confession).filter((c) => c.value !== within);

  return (
    <article className="flex h-full flex-col">
      <Rule seed={seedFrom(confession.id)} />
      <RichText
        confession={confession}
        className="mb-4 mt-6 text-pretty break-words font-confession text-xl leading-snug md:text-2xl md:leading-snug"
      />
      {!isBuiltIn(confession) && note && (
        <ReturnedNote id={confession.id} note={note} onEdit={() => onEdit(confession)} />
      )}
      <div className="mt-auto flex items-end justify-between gap-4">
        <div className="min-w-0 space-y-1 py-1.5 text-sm">
          {isBuiltIn(confession) ? (
            <p className="text-muted-foreground">
              {place ? (
                <Link
                  to={place}
                  className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
                >
                  {sourceOf(confession)}
                </Link>
              ) : (
                sourceOf(confession)
              )}
            </p>
          ) : (
            <PostState id={confession.id} />
          )}
          <ul className="-ml-1 flex flex-wrap gap-x-3 gap-y-1">
            {marks.map(({ value, label }) => (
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
          {isBuiltIn(confession) && !isPassage && (
            <VerseHeart
              id={confession.id}
              onTakeBack={onTakeBack && (() => onTakeBack(confession.id))}
            />
          )}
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
};
