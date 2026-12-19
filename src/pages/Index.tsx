import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Header } from "@/components/Header";
import { MoodSelector } from "@/components/MoodSelector";
import { ConfessionCard } from "@/components/ConfessionCard";
import { BackgroundPattern } from "@/components/BackgroundPattern";
import { BottomNavbar } from "@/components/BottomNavbar";
import { toast } from "@/components/ui/sonner";
import { useUserConfessions } from "@/hooks/use-user-confessions";
import {
  categoryLabels,
  getDailyConfession,
  getVisibleConfessions,
} from "@/lib/data";
import type { CategoryFilter, Mood, UserConfession } from "@/lib/types";

const NO_FILTER = { mood: null, category: null };

const Index = () => {
  // One filter at a time: choosing a mood clears the category, and the reverse.
  const [filter, setFilter] = useState<{
    mood: Mood | null;
    category: CategoryFilter | null;
  }>(NO_FILTER);
  const [dailyConfession] = useState(() => getDailyConfession());
  const own = useUserConfessions();

  const visible = getVisibleConfessions(filter, own.confessions);
  const isMine = filter.category === "my-confessions";
  const filterLabel = filter.mood
    ? `Showing confessions for when you feel ${filter.mood}`
    : isMine
      ? "Showing your confessions"
      : filter.category &&
        `Showing ${categoryLabels[filter.category].toLowerCase()} confessions`;

  const handleDelete = (confession: UserConfession) => {
    if (!own.remove(confession.id)) {
      toast.error("Couldn't delete that. Please try again.");
      return;
    }
    toast("Confession deleted", {
      action: { label: "Undo", onClick: () => own.restore(confession) },
    });
  };

  return (
    <div className="min-h-screen bg-divine-light/30 pb-24">
      <BackgroundPattern />
      <Header />

      <main className="max-w-5xl mx-auto px-4">
        <motion.section
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <h2 className="text-2xl font-script text-divine-blue mb-4 text-center">
            Today's Confession
          </h2>
          <div className="max-w-2xl mx-auto">
            <ConfessionCard confession={dailyConfession} />
          </div>
        </motion.section>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <MoodSelector
            selectedMood={filter.mood}
            onSelectMood={(mood) => setFilter({ mood, category: null })}
          />
        </motion.div>

        <AnimatePresence>
          {filterLabel && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center justify-between mb-6 mt-6 bg-white/70 backdrop-blur-sm p-3 rounded-lg shadow-sm border border-divine-light/50"
            >
              <p
                role="status"
                className="text-divine-blue font-handwritten text-lg"
              >
                {filterLabel}
              </p>
              <button
                type="button"
                onClick={() => setFilter(NO_FILTER)}
                className="shrink-0 p-2 text-sm text-divine-blue underline hover:text-divine-blue/80 font-elegant"
              >
                Reset filters
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {visible.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-6">
            {visible.map((confession, index) => (
              <motion.div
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
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-center text-divine-blue font-elegant text-xl py-8 bg-white/70 backdrop-blur-sm p-6 rounded-lg shadow-sm">
            {isMine
              ? "You haven't written a confession yet. Tap Add to write your first one."
              : "No confessions found. Please try another category or mood."}
          </p>
        )}
      </main>

      <BottomNavbar
        onHome={() => {
          setFilter(NO_FILTER);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onSelectCategory={(category) => setFilter({ mood: null, category })}
        selectedCategory={filter.category}
        onAddConfession={own.add}
      />
    </div>
  );
};

export default Index;
