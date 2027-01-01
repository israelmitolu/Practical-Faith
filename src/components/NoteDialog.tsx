import { useRef, useState, type FormEvent, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { useMarks } from "@/hooks/use-marks";
import { nameOf, parsePassageId } from "@/lib/bible";
import { confirm } from "@/lib/confirm";
import { jot, LONGEST_NOTE } from "@/lib/marks";

const NoteForm = ({
  id,
  onChanged,
  onDone,
}: {
  id: string;
  onChanged: (changed: boolean) => void;
  onDone: () => void;
}) => {
  const { marks, change } = useMarks();
  const [saved] = useState(() => marks.find((mark) => mark.id === id)?.note ?? "");
  const [text, setText] = useState(saved);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (change((current) => jot(current, id, text))) onDone();
  };

  const handleDelete = () => {
    if (!change((current) => jot(current, id, ""))) return;
    onDone();
    toast("Note deleted", {
      action: { label: "Undo", onClick: () => change((current) => jot(current, id, saved)) },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-5">
      <textarea
        autoFocus
        aria-label="Note"
        rows={6}
        maxLength={LONGEST_NOTE}
        placeholder="What is God saying to you here?"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChanged(e.target.value.trim() !== saved);
        }}
        className="block w-full resize-y rounded-2xl border border-input bg-surface px-4 py-3 text-base leading-relaxed placeholder:text-muted-foreground"
      />
      <div className="flex gap-2">
        {saved && (
          <Button type="button" variant="ghost" size="lg" onClick={handleDelete}>
            Delete
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={!text.trim() || text.trim() === saved}
          className="flex-1"
        >
          Save
        </Button>
      </div>
    </form>
  );
};

/** Writes or changes the note on a passage. Open while there's an `id`. */
export const NoteDialog = ({
  id,
  quote,
  onClose,
  returnTo,
}: {
  id: string | null;
  /** The verses it's about. */
  quote?: string;
  onClose: () => void;
  /** What to go back to, if what opened it will have gone. */
  returnTo?: RefObject<HTMLElement>;
}) => {
  // Kept while it closes, so the words don't go before the dialog does.
  const [shown, setShown] = useState({ id, quote });
  if (id && (id !== shown.id || quote !== shown.quote)) setShown({ id, quote });
  const changed = useRef(false);
  const close = () => {
    changed.current = false;
    onClose();
  };

  const handleClose = async () => {
    if (!changed.current) return close();
    const discard = await confirm({
      title: "Discard this note?",
      description: "What you've written here won't be saved.",
      yes: "Discard",
      no: "Keep writing",
      destructive: true,
    });
    if (discard) close();
  };

  const reference = shown.id ? parsePassageId(shown.id) : null;
  return (
    <Dialog open={!!id} onOpenChange={(open) => !open && void handleClose()}>
      <DialogContent
        {...(!shown.quote && { "aria-describedby": undefined })}
        className="sm:max-w-lg"
        onCloseAutoFocus={(e) => {
          if (!returnTo?.current) return;
          e.preventDefault();
          returnTo.current.focus({ preventScroll: true });
        }}
      >
        <DialogHeader>
          <DialogTitle>{reference && nameOf(reference)}</DialogTitle>
          {shown.quote && (
            <DialogDescription className="line-clamp-3 font-scripture text-lg leading-relaxed">
              {shown.quote}
            </DialogDescription>
          )}
        </DialogHeader>
        {shown.id && (
          <NoteForm
            key={shown.id}
            id={shown.id}
            onChanged={(isChanged) => (changed.current = isChanged)}
            onDone={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
