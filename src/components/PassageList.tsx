import { useMemo, useState, type CSSProperties } from "react";
import { ChevronDown, NotebookPen, X } from "lucide-react";
import { Link } from "react-router-dom";
import { NoteDialog } from "@/components/NoteDialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { usePassages } from "@/hooks/use-bible";
import { useMarks } from "@/hooks/use-marks";
import { addressOf, nameOf } from "@/lib/bible";
import { inkOf, paint, type Passage } from "@/lib/marks";
import { readSetting } from "@/lib/storage";
import { VERSIONS, type VersionId } from "@/lib/versions";
import { cn } from "@/lib/utils";

const PAGE = 20;
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The version they read, if it's one that comes with the app. */
const ownVersion = (): VersionId => {
  const chosen = readSetting("version");
  return (VERSIONS.find(({ id }) => id === chosen) ?? VERSIONS[0]).id;
};

/** What someone has highlighted or noted in their Bible, each leading back to its place. */
export const PassageList = ({
  passages,
  emptyMessage,
}: {
  passages: Passage[];
  emptyMessage: string;
}) => {
  const { marks, change } = useMarks();
  const [limit, setLimit] = useState(PAGE);
  const [noting, setNoting] = useState<string | null>(null);
  const [version] = useState(ownVersion);
  const shown = useMemo(() => passages.slice(0, limit), [passages, limit]);
  const ids = useMemo(() => shown.map(({ id }) => id), [shown]);
  const words = new Map(usePassages(ids, version).map(({ id, text }) => [id, text]));

  if (passages.length === 0) {
    return (
      <>
        <p className="max-w-prose font-hand text-xl leading-snug md:text-[1.75rem]">
          {emptyMessage}
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link to="/bible">Open the Bible</Link>
        </Button>
      </>
    );
  }

  const handleRemove = ({ reference }: Passage) => {
    const before = marks;
    if (!change((current) => paint(current, reference, ""))) return;
    toast("Highlight removed", {
      action: { label: "Undo", onClick: () => change(() => before) },
    });
  };

  return (
    <>
      <ul className="grid gap-x-14 gap-y-10 md:grid-cols-2">
        {shown.map((passage) => {
          const { id, reference, colour, note, at } = passage;
          const text = words.get(id);
          return (
            <li key={id} className="flex min-w-0 flex-col gap-3">
              {note && (
                <p className="whitespace-pre-line break-words text-lg leading-relaxed">{note}</p>
              )}
              {text && (
                <p
                  className={cn(
                    "text-pretty font-confession text-xl leading-relaxed",
                    note && "line-clamp-4 text-lg text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(!note && "marked")}
                    style={note ? undefined : ({ "--mark": inkOf(colour) } as CSSProperties)}
                  >
                    {text}
                  </span>
                </p>
              )}
              <div className="mt-auto flex items-center justify-between gap-4">
                <p className="min-w-0 text-sm text-muted-foreground">
                  <Link
                    to={addressOf(reference)}
                    className="rounded-sm text-foreground underline underline-offset-4"
                  >
                    {nameOf(reference)}
                  </Link>
                  {at && <span className="ml-3">{day.format(new Date(at))}</span>}
                </p>
                {note ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit note"
                    onClick={() => setNoting(id)}
                  >
                    <NotebookPen />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove highlight"
                    onClick={() => handleRemove(passage)}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {passages.length > limit && (
        <Button
          variant="outline"
          size="lg"
          className="mt-10"
          onClick={() => setLimit(limit + PAGE)}
        >
          <ChevronDown />
          Show more
        </Button>
      )}
      <NoteDialog
        id={noting}
        quote={noting ? words.get(noting) : undefined}
        onClose={() => setNoting(null)}
      />
    </>
  );
};
