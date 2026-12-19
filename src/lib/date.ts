/** A calendar day in the reader's own time zone, such as "2026-12-19". */
export const dayKey = (date = new Date()) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

/** The same day as a Date, at midnight in the reader's time zone. */
export const fromDayKey = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

/** The seven days, from Sunday, of the week a day is in. */
export const weekOf = (key: string) => {
  const date = fromDayKey(key);
  return Array.from(
    { length: 7 },
    (_, i) =>
      new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() - date.getDay() + i
      )
  );
};
