/*
 * Asks before something that can't easily be taken back. One question at a time: the
 * dialog that shows it is in App.
 */

export interface Question {
  title: string;
  description?: string;
  /** What the button that goes ahead says, such as "Delete". */
  yes: string;
  no?: string;
  /** Whether going ahead loses something. */
  destructive?: boolean;
}

export interface Asked extends Question {
  answer: (yes: boolean) => void;
}

let asked: Asked | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

export const getAsked = () => asked;
export const subscribeToAsked = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Shows the question, and says whether they went ahead. */
export const confirm = (question: Question) =>
  new Promise<boolean>((resolve) => {
    // A new question means the last one wasn't answered.
    asked?.answer(false);
    const self: Asked = {
      ...question,
      answer: (yes) => {
        if (asked === self) {
          asked = null;
          tell();
        }
        resolve(yes);
      },
    };
    asked = self;
    tell();
  });
