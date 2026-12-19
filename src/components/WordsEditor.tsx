import type { ReactNode } from "react";
import { Extension, type JSONContent } from "@tiptap/core";
import { Bold } from "@tiptap/extension-bold";
import { Document } from "@tiptap/extension-document";
import { Heading } from "@tiptap/extension-heading";
import { Highlight } from "@tiptap/extension-highlight";
import { Italic } from "@tiptap/extension-italic";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Text } from "@tiptap/extension-text";
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { parse, write, type Line, type Style } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

/*
 * Loaded when someone starts writing. Pasted text keeps only what can be made here.
 */

const MARK_NAMES: Record<string, keyof Style> = {
  bold: "bold",
  italic: "italic",
  highlight: "marked",
};

const toDocument = (text: string): JSONContent => ({
  type: "doc",
  content: parse(text).map(({ heading, spans }) => ({
    ...(heading ? { type: "heading", attrs: { level: 2 } } : { type: "paragraph" }),
    content: spans.map(({ text, ...style }) => ({
      type: "text",
      text,
      marks: Object.entries(MARK_NAMES)
        .filter(([, name]) => style[name])
        .map(([type]) => ({ type })),
    })),
  })),
});

const toText = (document: JSONContent) =>
  write(
    (document.content ?? []).map(
      (block): Line => ({
        heading: block.type === "heading",
        spans: (block.content ?? []).map((node) => ({
          text: node.text ?? "",
          ...Object.fromEntries((node.marks ?? []).map((m) => [MARK_NAMES[m.type], true])),
        })),
      })
    )
  ).trim();

const extensions = [
  Document,
  Paragraph,
  Text,
  Bold,
  Italic,
  Highlight.configure({ HTMLAttributes: { class: "marked" } }),
  Heading.configure({ levels: [2] }),
  UndoRedo,
  Placeholder.configure({ placeholder: "I am…" }),
  Extension.create({
    name: "lineBreak",
    addKeyboardShortcuts() {
      return { "Shift-Enter": () => this.editor.commands.splitBlock() };
    },
  }),
];

const Tool = ({
  label,
  on,
  onPress,
  children,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    aria-pressed={on}
    // Keeps the keyboard up and the words selected.
    onMouseDown={(e) => e.preventDefault()}
    onClick={onPress}
    className={cn(
      "flex h-11 w-11 items-center justify-center rounded-lg font-confession text-xl",
      on ? "bg-foreground/10" : "hover:bg-foreground/5"
    )}
  >
    {children}
  </button>
);

const WordsEditor = ({
  text,
  onChange,
}: {
  /** What to start with. Later changes only come out, through `onChange`. */
  text: string;
  onChange: (text: string) => void;
}) => {
  const editor = useEditor({
    extensions,
    content: toDocument(text),
    autofocus: "end",
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Your words",
        class: "rich-text lined-paper min-h-[9rem] outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange(toText(editor.getJSON())),
  });
  const on = useEditorState({
    editor,
    selector: ({ editor }) => ({
      heading: editor.isActive("heading"),
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      highlight: editor.isActive("highlight"),
    }),
  });

  return (
    <div className="overflow-hidden rounded-xl border border-input bg-surface focus-within:ring-2 focus-within:ring-ring">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex gap-0.5 border-b border-border px-1.5 py-1"
      >
        <Tool
          label="Heading"
          on={on.heading}
          onPress={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <span className="text-2xl leading-none">H</span>
        </Tool>
        <Tool label="Bold" on={on.bold} onPress={() => editor.chain().focus().toggleBold().run()}>
          <strong>B</strong>
        </Tool>
        <Tool
          label="Italic"
          on={on.italic}
          onPress={() => editor.chain().focus().toggleItalic().run()}
        >
          <em>I</em>
        </Tool>
        <Tool
          label="Highlight"
          on={on.highlight}
          onPress={() => editor.chain().focus().toggleHighlight().run()}
        >
          <mark className="marked px-1.5">A</mark>
        </Tool>
      </div>
      <EditorContent editor={editor} className="max-h-[38dvh] overflow-y-auto" />
    </div>
  );
};

export default WordsEditor;
