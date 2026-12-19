import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Mark } from "@/components/Mark";
import { Rule } from "@/components/Rule";
import { ShareActions } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { categories } from "@/lib/data";
import { seedFrom } from "@/lib/marker";
import { isBuiltIn, type Category, type Confession, type UserConfession } from "@/lib/types";

interface ConfessionItemProps {
  confession: Confession;
  /** A category not worth naming, because the whole page is about it. */
  within?: Category;
  onUpdate: (id: string, text: string) => boolean;
  onDelete: (confession: UserConfession) => void;
}

const categoriesOf = (confession: Confession) => {
  const names = isBuiltIn(confession)
    ? [confession.category]
    : confession.categories.map((name) => name.toLowerCase());
  return categories.filter((c) => names.includes(c.value));
};

export const ConfessionItem = ({
  confession,
  within,
  onUpdate,
  onDelete,
}: ConfessionItemProps) => {
  const [draft, setDraft] = useState<string | null>(null);

  const handleSave = () => {
    if (!draft?.trim()) return;
    if (!onUpdate(confession.id, draft)) {
      toast.error("Couldn't save. Your browser's storage is full or blocked.");
      return;
    }
    setDraft(null);
    toast.success("Confession updated");
  };

  if (draft !== null) {
    return (
      <div className="space-y-3 pt-6">
        <Textarea
          autoFocus
          aria-label="Confession text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="lined-paper min-h-32"
        />
        <div className="flex gap-2">
          <Button disabled={!draft.trim()} onClick={handleSave}>
            Save
          </Button>
          <Button variant="ghost" onClick={() => setDraft(null)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <article className="flex h-full flex-col">
      <Rule seed={seedFrom(confession.id)} />
      <p className="mb-4 mt-6 whitespace-pre-line text-pretty break-words font-confession text-2xl leading-snug">
        {confession.text}
      </p>
      <div className="mt-auto flex items-end justify-between gap-4">
        <div className="min-w-0 space-y-1 py-1.5 text-sm">
          {isBuiltIn(confession) && (
            <p className="text-muted-foreground">{confession.scripture}</p>
          )}
          <ul className="-ml-1 flex flex-wrap gap-x-3 gap-y-1">
            {categoriesOf(confession).filter((c) => c.value !== within).map(({ value, label }) => (
              <li key={value}>
                <Link
                  to={`/explore/${value}`}
                  className="group inline-block rounded-sm py-1"
                >
                  <Mark category={value}>{label}</Mark>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="-mr-2 flex shrink-0">
          <ShareActions confession={confession} />
          {!isBuiltIn(confession) && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Edit confession"
                onClick={() => setDraft(confession.text)}
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete confession"
                className="text-destructive"
                onClick={() => onDelete(confession)}
              >
                <Trash2 />
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
};
