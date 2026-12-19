import { useState } from "react";
import { Drawer } from "vaul";
import { CategorySelector } from "@/components/CategorySelector";
import type { CategoryFilter } from "@/lib/types";
import { Bookmark } from "lucide-react";

interface CategoriesDrawerProps {
  onSelectCategory: (category: CategoryFilter) => void;
  selectedCategory: CategoryFilter | null;
}

export const CategoriesDrawer = ({
  onSelectCategory,
  selectedCategory,
}: CategoriesDrawerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        <button className="flex flex-col items-center gap-1 h-auto py-2">
          <Bookmark className="h-6 w-6 text-divine-blue/60" />
          <span className="font-calligraphy text-base text-divine-blue/60">
            Categories
          </span>
        </button>
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-black/40 z-50" />
        <Drawer.Content aria-describedby={undefined} className="fixed z-50 bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md rounded-t-xl h-[50vh] md:h-[40vh] lg:h-[35vh] flex flex-col">
          <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-zinc-300 mb-8 mt-4" />
          <div className="p-6 flex-1 overflow-y-auto">
            <Drawer.Title className="text-2xl font-script text-divine-blue mb-4 text-center">
              Explore by Category
            </Drawer.Title>
            <CategorySelector
              onSelectCategory={(category) => {
                onSelectCategory(category);
                setOpen(false);
              }}
              selectedCategory={selectedCategory}
            />
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
};
