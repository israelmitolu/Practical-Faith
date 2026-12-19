import { ConfessionItem } from "@/components/ConfessionItem";
import { toast } from "@/components/ui/sonner";
import { useApp } from "@/hooks/use-app";
import type { Confession, UserConfession } from "@/lib/types";

interface ConfessionListProps {
  confessions: Confession[];
  emptyMessage?: string;
}

export const ConfessionList = ({
  confessions,
  emptyMessage = "Nothing here yet.",
}: ConfessionListProps) => {
  const { own } = useApp();

  const handleDelete = (confession: UserConfession) => {
    if (!own.remove(confession.id)) {
      toast.error("Couldn't delete that. Please try again.");
      return;
    }
    toast("Confession deleted", {
      action: { label: "Undo", onClick: () => own.restore(confession) },
    });
  };

  if (confessions.length === 0) {
    return (
      <p className="max-w-prose border-t pt-6 text-lg text-muted-foreground">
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
            onUpdate={own.update}
            onDelete={handleDelete}
          />
        </li>
      ))}
    </ul>
  );
};
