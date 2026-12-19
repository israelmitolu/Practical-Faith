import { ConfessionItem } from "@/components/ConfessionItem";
import { toast } from "@/components/ui/sonner";
import { useApp } from "@/hooks/use-app";
import { isPublic, ownPosts, setPublic } from "@/lib/posts";
import type { Category, Confession, UserConfession } from "@/lib/types";

interface ConfessionListProps {
  confessions: Confession[];
  /** The category the list is about, so its items needn't repeat it. */
  category?: Category;
  emptyMessage?: string;
}

export const ConfessionList = ({
  confessions,
  category,
  emptyMessage = "Nothing here yet.",
}: ConfessionListProps) => {
  const { own, openWrite } = useApp();

  const handleDelete = (confession: UserConfession) => {
    const wasPublic = isPublic(ownPosts.get(), confession.id);
    if (!own.remove(confession.id)) {
      toast.error("Couldn't delete that. Please try again.");
      return;
    }
    toast("Deleted", {
      action: {
        label: "Undo",
        onClick: () => {
          if (own.restore(confession) && wasPublic) setPublic(confession.id, true);
        },
      },
    });
  };

  if (confessions.length === 0) {
    return (
      <p className="max-w-prose font-hand text-2xl leading-snug md:text-[1.75rem]">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="grid gap-x-14 gap-y-10 md:grid-cols-2">
      {confessions.map((confession) => (
        <li key={confession.id}>
          <ConfessionItem
            confession={confession}
            within={category}
            onEdit={openWrite}
            onDelete={handleDelete}
          />
        </li>
      ))}
    </ul>
  );
};
