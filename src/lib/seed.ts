/** A whole number for a piece of text, so that the same text always gets the same thing. */
export const seedFrom = (text: string) =>
  [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
