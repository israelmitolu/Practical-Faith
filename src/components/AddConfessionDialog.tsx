import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { userCategories } from "@/lib/data";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AddConfessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (text: string, categories: string[]) => boolean;
}

export const AddConfessionDialog = ({
  open,
  onOpenChange,
  onAdd,
}: AddConfessionDialogProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [text, setText] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);

  const toggleCategory = (category: Category) =>
    setCategories((current) =>
      current.includes(category)
        ? current.filter((c) => c !== category)
        : [...current, category]
    );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (!onAdd(text, categories)) {
      toast.error("Couldn't save. Your browser's storage is full or blocked.");
      return;
    }
    setText("");
    setCategories([]);
    onOpenChange(false);
    toast.success("Confession saved", {
      action:
        pathname === "/mine"
          ? undefined
          : { label: "View", onClick: () => navigate("/mine") },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-script text-divine-blue">
            Add Your Confession
          </DialogTitle>
          <DialogDescription>
            It stays on this device. Only you can see it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="confession" className="mb-2 block text-divine-blue">
              Your confession
            </Label>
            <Textarea
              id="confession"
              rows={5}
              placeholder="Write your confession here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="text-base"
              required
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-divine-blue">
              Categories (choose any that fit)
            </legend>
            <div className="flex flex-wrap gap-2">
              {userCategories.map(({ value: category, label }) => {
                const selected = categories.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCategory(category)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-sm shadow-sm transition-colors",
                      selected
                        ? "bg-divine-blue text-white"
                        : "bg-divine-light text-divine-blue hover:bg-divine-blue/10"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Button
            type="submit"
            disabled={!text.trim()}
            className="w-full bg-divine-blue hover:bg-divine-blue/90"
          >
            Save confession
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
