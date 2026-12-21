import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { ConfessionItem } from "@/components/ConfessionItem";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useApp } from "@/hooks/use-app";
import { useFreshVerseHearts } from "@/hooks/use-verse-hearts";
import { useAccount } from "@/hooks/use-account";
import { confirm } from "@/lib/confirm";
import { isPublic, ownPosts, setPublic } from "@/lib/posts";
import { reflow } from "@/lib/reflow";
import { heartVerse, verseHearts } from "@/lib/verse-hearts";
import { isBuiltIn, type Category, type Confession, type UserConfession } from "@/lib/types";

const PAGE = 20;

/** How far each list was opened, by place in the browser's history, for coming back to. */
const opened = new Map<string, number>();

interface ConfessionListProps {
  confessions: Confession[];
  /** The category the list is about, so its items needn't repeat it. */
  category?: Category;
  emptyMessage?: string;
  /** It's what they've hearted, so one goes from it as soon as it's taken back. */
  isHearted?: boolean;
}

export const ConfessionList = ({
  confessions,
  category,
  emptyMessage = "Nothing here yet.",
  isHearted,
}: ConfessionListProps) => {
  const { own, openWrite } = useApp();
  const { email } = useAccount();
  const { key } = useLocation();
  const [, setOpened] = useState(0);
  const limit = opened.get(key) ?? PAGE;
  useFreshVerseHearts(confessions.some(isBuiltIn));

  const handleMore = () => {
    opened.set(key, limit + PAGE);
    setOpened(limit + PAGE);
  };

  const list = useRef<HTMLUListElement>(null);
  const items = () => (list.current?.children ?? []) as Iterable<HTMLElement>;

  const handleDelete = async (confession: UserConfession) => {
    const wasPublic = isPublic(ownPosts.get(), confession.id);
    const sure = await confirm({
      title: "Delete this confession?",
      description: wasPublic
        ? "It comes down from Explore too."
        : email
          ? "It goes from this device and your account."
          : "It goes from this device.",
      yes: "Delete",
      no: "Keep it",
      destructive: true,
    });
    if (!sure) return;
    reflow(items, () => {
      if (!own.remove(confession.id)) {
        toast.error("Couldn't delete that. Please try again.");
        return;
      }
      toast("Deleted", {
        action: {
          label: "Undo",
          onClick: () =>
            reflow(items, () => {
              if (own.restore(confession) && wasPublic) setPublic(confession.id, true);
            }),
        },
      });
    });
  };

  const failed = () => toast.error("Something went wrong. Please try again.");

  const handleTakeBack = (id: string) => {
    const at = verseHearts.get().mine.indexOf(id);
    reflow(items, () => {
      heartVerse(id).catch(failed);
      toast("Removed from Hearted", {
        action: {
          label: "Undo",
          onClick: () => reflow(items, () => void heartVerse(id, at).catch(failed)),
        },
      });
    });
  };

  if (confessions.length === 0) {
    return (
      <p className="max-w-prose font-hand text-xl leading-snug md:text-[1.75rem]">
        {emptyMessage}
      </p>
    );
  }

  return (
    <>
      <ul ref={list} className="grid gap-x-14 gap-y-10 md:grid-cols-2">
        {confessions.slice(0, limit).map((confession) => (
          <li key={confession.id}>
            <ConfessionItem
              confession={confession}
              within={category}
              onEdit={openWrite}
              onDelete={(confession) => void handleDelete(confession)}
              onTakeBack={isHearted ? handleTakeBack : undefined}
            />
          </li>
        ))}
      </ul>
      {confessions.length > limit && (
        <Button variant="outline" size="lg" className="mt-10" onClick={handleMore}>
          <ChevronDown />
          Show more
        </Button>
      )}
    </>
  );
};
