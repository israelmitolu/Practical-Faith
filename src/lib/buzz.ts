/**
 * A small tap felt in the hand, on phones that can. iPhones can't, and browsers ignore
 * it unless someone has just touched the page, which is the only time it's used.
 */
export const buzz = (pattern: number | number[] = 12) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not having it is fine.
  }
};
