/*
 * Words someone wrote, with headings, bold, italics and highlighting. They're kept as
 * plain text with a few marks in it, so what's saved stays readable and can't hold HTML:
 *
 *   # A heading
 *   **bold**, *italic* and ==highlighted==
 *
 * A backslash before a mark makes it an ordinary character.
 */

export interface Style {
  bold?: boolean;
  italic?: boolean;
  marked?: boolean;
}

export interface Span extends Style {
  text: string;
}

/** One line. A blank line has no spans. */
export interface Line {
  heading: boolean;
  spans: Span[];
}

const MARKS = [
  ["**", "bold"],
  ["*", "italic"],
  ["==", "marked"],
] as const;

type Token = { mark: keyof Style } | { text: string };

const tokensOf = (line: string) => {
  const tokens: Token[] = [];
  for (let i = 0; i < line.length; ) {
    const found = MARKS.find(([mark]) => line.startsWith(mark, i));
    if (found) {
      tokens.push({ mark: found[1] });
      i += found[0].length;
      continue;
    }
    if (line[i] === "\\" && /[\\*=#]/.test(line[i + 1] ?? "")) i++;
    tokens.push({ text: line[i++] });
  }
  return tokens;
};

const symbolOf = (style: keyof Style) => MARKS.find(([, name]) => name === style)![0];

const parseLine = (line: string): Line => {
  const heading = /^#\s+\S/.test(line);
  const tokens = tokensOf(heading ? line.replace(/^#\s+/, "") : line);
  const spans: Span[] = [];
  const on: Style = {};

  const add = (text: string) => {
    const last = spans[spans.length - 1];
    if (last && MARKS.every(([, style]) => !last[style] === !on[style])) last.text += text;
    else spans.push({ text, ...on });
  };

  tokens.forEach((token, i) => {
    if ("text" in token) return add(token.text);
    const { mark } = token;
    if (on[mark]) {
      delete on[mark];
      return;
    }
    // A mark opens only in front of a word, and only if something closes it.
    const next = tokens.slice(i + 1).find((t) => "text" in t);
    const closes = tokens.slice(i + 1).some((t) => "mark" in t && t.mark === mark);
    if (closes && next && "text" in next && next.text.trim()) on[mark] = true;
    else add(symbolOf(mark));
  });
  return { heading, spans };
};

export const parse = (text: string): Line[] => text.split(/\r?\n/).map(parseLine);

const escape = (text: string) =>
  text.replace(/\\(?=[\\*=#]|$)/g, "\\\\").replace(/[*=]/g, "\\$&");

const writeLine = ({ heading, spans }: Line) => {
  // Marks hug words: spaces at either end of a styled part go outside it.
  const parts = spans.flatMap((span): Span[] => {
    const [, before, middle, after] = /^(\s*)([^]*?)(\s*)$/.exec(span.text)!;
    if (!middle) return [{ text: span.text }];
    return [{ text: before }, { ...span, text: middle }, { text: after }].filter(
      (part) => part.text
    );
  });

  let line = "";
  const on: (keyof Style)[] = [];
  const toggle = (wanted: Style) => {
    // Whatever opened last closes first.
    const closing = on.filter((style) => !wanted[style]).reverse();
    closing.forEach((style) => {
      line += symbolOf(style);
      on.splice(on.indexOf(style), 1);
    });
    MARKS.forEach(([symbol, style]) => {
      if (wanted[style] && !on.includes(style)) {
        line += symbol;
        on.push(style);
      }
    });
  };
  for (const part of parts) {
    toggle(part);
    line += escape(part.text);
  }
  toggle({});
  if (heading && line.trim()) return `# ${line.trimStart()}`;
  return line.replace(/^#(?=\s)/, "\\#");
};

export const write = (lines: Line[]) => lines.map(writeLine).join("\n");

/** The words alone, for searching, sharing and reading out. */
export const plain = (text: string) =>
  parse(text)
    .map(({ spans }) => spans.map((span) => span.text).join(""))
    .join("\n");
