export interface Fitted {
  size: number;
  lines: string[];
}

interface Room {
  text: string;
  width: number;
  height: number;
  /** The largest and smallest the letters may be, in pixels. */
  max: number;
  min: number;
  /** Line height, as a share of the size. */
  leading: number;
  /** How wide some text is at a size. */
  measure: (text: string, size: number) => number;
}

/** Breaks a paragraph into lines. A word too long for any line is cut. */
const wrap = (text: string, fits: (line: string) => boolean) => {
  const lines: string[] = [];
  for (const paragraph of text.trim().split(/\n+/)) {
    let line = "";
    for (let word of paragraph.trim().split(/\s+/)) {
      if (line && fits(`${line} ${word}`)) {
        line += ` ${word}`;
        continue;
      }
      if (line) lines.push(line);
      while (!fits(word) && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && !fits(word.slice(0, cut))) cut--;
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines;
};

/**
 * Sets words as large as they can be in a space. If they don't fit at the smallest
 * size, they end in an ellipsis.
 */
export const fitText = ({ text, width, height, max, min, leading, measure }: Room): Fitted => {
  const at = (size: number, within = width) =>
    wrap(text, (line) => measure(line, size) <= within);
  const room = (size: number) => Math.max(1, Math.floor(height / (size * leading)));

  let size = max;
  let lines = at(size);
  while (lines.length > room(size) && size > min) {
    size = Math.max(min, size - 2);
    lines = at(size);
  }

  if (lines.length > room(size)) {
    lines = lines.slice(0, room(size));
    let last = lines[lines.length - 1];
    while (last && measure(`${last}…`, size) > width) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.replace(/[\s.,;:!?]+$/, "")}…`;
    return { size, lines };
  }

  // Even the lines out, so a word isn't left alone on the last one.
  for (let within = width * 0.96; within > width * 0.6; within -= width * 0.03) {
    const tighter = at(size, within);
    if (tighter.length > lines.length) break;
    lines = tighter;
  }
  return { size, lines };
};

/**
 * Sets several texts at one size, as large as they can all be in a space. If they don't fit
 * at the smallest, the long ones give way to the short ones.
 */
export const fitTogether = ({
  texts,
  height,
  max,
  min,
  leading,
  ...rest
}: Omit<Room, "text"> & { texts: string[] }): { size: number; lines: string[][] } => {
  const at = (size: number, rows: number[]) =>
    texts.map(
      (text, i) =>
        fitText({ ...rest, text, leading, max: size, min: size, height: rows[i] * size * leading })
          .lines
    );
  const free = texts.map(() => Infinity);
  for (let size = max; ; size = Math.max(min, size - 2)) {
    const lines = at(size, free);
    let left = Math.floor(height / (size * leading));
    if (lines.reduce((sum, { length }) => sum + length, 0) <= left) return { size, lines };
    if (size > min) continue;

    const rows = lines.map(({ length }) => length);
    const shortestFirst = rows.map((_, i) => i).sort((a, b) => rows[a] - rows[b]);
    shortestFirst.forEach((i, done) => {
      rows[i] = Math.max(1, Math.min(rows[i], Math.floor(left / (texts.length - done))));
      left -= rows[i];
    });
    // Half a row more, so that rounding can't lose one.
    return { size, lines: at(size, rows.map((row) => row + 0.5)) };
  }
};
