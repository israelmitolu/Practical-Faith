import { motion } from "framer-motion";
import { ConfessionCard } from "@/components/ConfessionCard";
import { toast } from "@/components/ui/sonner";
import { useOwnConfessions } from "@/hooks/use-own-confessions";
import type { Confession, UserConfession } from "@/lib/types";

interface ConfessionGridProps {
  confessions: Confession[];
  emptyMessage?: string;
}

export const ConfessionGrid = ({
  confessions,
  emptyMessage = "Nothing here yet.",
}: ConfessionGridProps) => {
  const own = useOwnConfessions();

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
      <p className="text-center text-divine-blue font-elegant text-xl bg-white/70 backdrop-blur-sm p-8 rounded-lg shadow-sm">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {confessions.map((confession, index) => (
        <motion.li
          key={confession.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(index, 8) * 0.05 }}
        >
          <ConfessionCard
            confession={confession}
            onUpdate={own.update}
            onDelete={handleDelete}
          />
        </motion.li>
      ))}
    </ul>
  );
};
