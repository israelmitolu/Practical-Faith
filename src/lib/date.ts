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

/** The weeks of a month such as "2027-01", from Sunday, with null outside it. */
export const monthOf = (month: string): (Date | null)[][] => {
  const first = fromDayKey(`${month}-01`);
  const [year, index] = [first.getFullYear(), first.getMonth()];
  const last = new Date(year, index + 1, 0).getDate();
  const before = first.getDay();
  return Array.from({ length: Math.ceil((before + last) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, i) => {
      const day = week * 7 + i - before + 1;
      return day >= 1 && day <= last ? new Date(year, index, day) : null;
    })
  );
};

const ago = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const STEPS = [
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.35],
  ["month", 12],
  ["year", Infinity],
] as const;

/** How long ago something was, such as "2 hours ago" or "yesterday". */
export const timeAgo = (date: Date, now = new Date()) => {
  let amount = (now.getTime() - date.getTime()) / 60_000;
  if (amount < 1) return "just now";
  for (const [unit, size] of STEPS) {
    if (amount < size) return ago.format(-Math.floor(amount), unit);
    amount /= size;
  }
  return "";
};
