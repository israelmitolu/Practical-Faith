import { Fragment, useState, type CSSProperties } from "react";
import { NotebookPen } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { nameOf, type Reference } from "@/lib/bible";
import type { PageStyle } from "@/lib/display";
import type { Block, Note, Piece } from "@/lib/layout";
import { inkOf, type Passage } from "@/lib/marks";
import { cn } from "@/lib/utils";

/** How far in a line of poetry starts. What runs over goes further in, so it's clear it does. */
const INDENT = {
  p: "",
  "1": "pl-6 -indent-6",
  "2": "pl-12 -indent-6",
  "3": "pl-16 -indent-6",
  r: "text-right",
};

const Footnote = ({ note, reference }: { note: Note; reference: Reference }) => (
  <Popover>
    <sup>
      <PopoverTrigger
        aria-label={`Footnote ${note.letter}`}
        className="text-primary hover:bg-accent"
      >
        {note.letter}
      </PopoverTrigger>
    </sup>
    <PopoverContent align="center" className="indent-0">
      <p className="text-sm text-muted-foreground">
        {nameOf({ ...reference, first: note.verse, last: note.verse })}
      </p>
      <p className="mt-1 text-left text-lg leading-relaxed">{note.text}</p>
    </PopoverContent>
  </Popover>
);

export interface Range {
  first: number;
  last: number;
}

/**
 * A chapter, set like the page of a Bible. A verse's number is the button that picks it, for
 * keyboards and screen readers. Anyone else can tap anywhere on its words.
 */
export const Scripture = ({
  blocks,
  reference,
  style,
  range,
  colours,
  notes,
  onPick,
  onNote,
}: {
  blocks: Block[];
  reference: Reference;
  style: PageStyle;
  range: Range | null;
  /** What's highlighted, by verse. */
  colours: Map<number, string>;
  notes: Passage[];
  onPick: (verse: number) => void;
  onNote: (note: Passage) => void;
}) => {
  /** What's been highlighted since the page opened, which is drawn on. The rest is just there. */
  const [drawn, setDrawn] = useState({ colours, fresh: new Set<number>() });
  if (drawn.colours !== colours) {
    const fresh = new Set(
      [...colours].filter(([n, c]) => drawn.colours.get(n) !== c || drawn.fresh.has(n)).map(([n]) => n)
    );
    setDrawn({ colours, fresh });
  }

  /** The last piece of each verse, which the signs for their notes go after. */
  const ends = new Map<number, Piece>();
  for (const block of blocks) {
    if ("pieces" in block) for (const piece of block.pieces) ends.set(piece.verse, piece);
  }

  const verse = (piece: Piece, i: number) => {
    const { verse: number, starts, text } = piece;
    const picked = !!range && number >= range.first && number <= range.last;
    const colour = colours.get(number);
    const words = text.trimEnd();
    return (
      <Fragment key={`${number} ${i}`}>
        {/* A number stays on the line of its first word, and a footnote with its last. */}
        <span className="whitespace-nowrap">
          {starts && (
            <sup className="mr-[0.25em]">
              <button
                type="button"
                data-verse={number}
                aria-label={`Verse ${number}${colour ? ", highlighted" : ""}`}
                aria-pressed={picked}
                onClick={() => onPick(number)}
                className="tabular-nums text-muted-foreground"
              >
                {number}
              </button>
            </sup>
          )}
          <span
            className={cn("verse whitespace-normal", colour && "marked", drawn.fresh.has(number) && "marking")}
            data-picked={picked}
            style={colour ? ({ "--ink": inkOf(colour) } as CSSProperties) : undefined}
            onClick={() => {
              // Choosing words to copy isn't a tap.
              if (getSelection()?.isCollapsed !== false) onPick(number);
            }}
          >
            {words}
          </span>
          {piece.notes.map((note) => (
            <Footnote key={note.letter} note={note} reference={reference} />
          ))}
          {ends.get(number) === piece &&
            notes
              .filter(({ reference: { last } }) => last === number)
              .map((note) => (
                <button
                  key={note.id}
                  type="button"
                  aria-label={`Your note on ${nameOf(note.reference)}`}
                  onClick={() => onNote(note)}
                  className="mx-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full align-middle indent-0 text-primary hover:bg-accent"
                >
                  <NotebookPen className="h-[17.6px] w-[17.6px]" aria-hidden="true" />
                </button>
              ))}
        </span>
        {text.length > words.length && " "}
      </Fragment>
    );
  };

  return (
    <div
      className="scripture"
      style={
        {
          "--page-size": style.size,
          "--page-leading": style.leading,
          "--page-font": style.sans ? "var(--font-app)" : undefined,
        } as CSSProperties
      }
    >
      {blocks.map((block, i) => {
        if (block.kind === "heading") {
          return (
            <h2
              key={i}
              className="mb-[0.45em] mt-[1.5em] text-balance font-sans text-[1.28em] font-semibold leading-[1.25] tracking-[-0.012em] first:mt-0"
            >
              {block.text}
            </h2>
          );
        }
        if (block.kind === "gap") return <div key={i} aria-hidden="true" className="h-[0.9em]" />;
        return (
          <p
            key={i}
            className={cn(
              INDENT[block.kind],
              block.kind === "p" && (style.listed ? "mb-[0.45em]" : "mb-[0.85em]")
            )}
          >
            {block.pieces.map(verse)}
          </p>
        );
      })}
    </div>
  );
};
