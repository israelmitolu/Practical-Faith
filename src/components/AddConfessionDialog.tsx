import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Mark } from "@/components/Mark";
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
import { useAccount } from "@/hooks/use-account";
import { userCategories } from "@/lib/data";
import type { Category } from "@/lib/types";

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
  const { email } = useAccount();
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
          <DialogTitle>Write a confession</DialogTitle>
          <DialogDescription>
            {email
              ? "It's saved to your account. Other people can't see it."
              : "It stays on this device. Only you can see it."}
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
              maxLength={5000}
              placeholder="I am…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="lined-paper"
              required
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Categories (choose any that fit)
            </legend>
            <div className="-mx-1.5 flex flex-wrap gap-x-1">
              {userCategories.map(({ value: category, label }) => {
                const selected = categories.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCategory(category)}
                    className="h-11 rounded-md px-1.5 text-lg font-medium hover:underline hover:underline-offset-4"
                  >
                    {selected ? (
                      <Mark category={category} drawn>
                        {label}
                      </Mark>
                    ) : (
                      <span className="px-[0.22em]">{label}</span>
                    )}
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
