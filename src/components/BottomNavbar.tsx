import { useState } from "react";
import { Home, PlusCircle } from "lucide-react";
import { motion } from "framer-motion";
import { AddConfessionDialog } from "@/components/AddConfessionDialog";
import { CategoriesDrawer } from "@/components/CategoriesDrawer";
import { Button } from "@/components/ui/button";
import type { CategoryFilter } from "@/lib/types";

interface BottomNavbarProps {
  onHome: () => void;
  onSelectCategory: (category: CategoryFilter) => void;
  selectedCategory: CategoryFilter | null;
  onAddConfession: (text: string, categories: string[]) => boolean;
}

export const BottomNavbar = ({
  onHome,
  onSelectCategory,
  selectedCategory,
  onAddConfession,
}: BottomNavbarProps) => {
  const [showAddForm, setShowAddForm] = useState(false);

  return (
    <>
      <motion.nav
        aria-label="Main"
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 100, damping: 15, delay: 0.5 }}
        className="fixed bottom-0 left-0 right-0 backdrop-blur-md bg-white/60 shadow-lg py-3 px-4 border-t border-divine-light/50 z-40"
      >
        <div className="max-w-md mx-auto flex justify-around items-center">
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 h-auto py-2"
              onClick={onHome}
            >
              <Home className="h-6 w-6 text-divine-blue" />
              <span className="font-calligraphy text-base text-divine-blue">
                Home
              </span>
            </Button>
          </motion.div>

          <CategoriesDrawer
            onSelectCategory={onSelectCategory}
            selectedCategory={selectedCategory}
          />

          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-divine-blue/90 hover:bg-divine-blue backdrop-blur-sm text-white rounded-full flex flex-col items-center gap-1 h-auto py-2 px-4 shadow-md"
            >
              <PlusCircle className="h-6 w-6" />
              <span className="font-calligraphy text-base">Add</span>
            </Button>
          </motion.div>
        </div>
      </motion.nav>

      <AddConfessionDialog
        open={showAddForm}
        onOpenChange={setShowAddForm}
        onAdd={onAddConfession}
      />
    </>
  );
};
