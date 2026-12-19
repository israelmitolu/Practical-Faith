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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a confession</DialogTitle>
          <DialogDescription>
            It stays on this device. Only you can see it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="confession" className="mb-2 block">
              Your confession
            </Label>
            <Textarea
              id="confession"
              rows={5}
              placeholder="I am…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="font-confession text-xl leading-snug"
              required
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">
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
                    style={
                      selected
                        ? { backgroundColor: `var(--mark-${category})` }
                        : undefined
                    }
                    className={cn(
                      "h-10 rounded-full border px-4 text-sm font-medium transition-colors",
                      selected
                        ? "border-foreground"
                        : "border-input/60 bg-surface hover:bg-accent"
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
            size="lg"
            disabled={!text.trim()}
            className="w-full"
          >
            Save confession
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
