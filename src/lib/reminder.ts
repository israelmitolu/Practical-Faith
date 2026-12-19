import { HOME } from "./address";
import { dayKey } from "./date";

/*
 * Reminders live in someone's own calendar: it already knows how to reach them, with
 * the app closed and without an account.
 */

export const DEFAULT_TIME = "07:00";

export const isTime = (value: string) => /^\d{2}:\d{2}$/.test(value);

/** When it first goes off: today if the time is still to come, otherwise tomorrow. */
const firstAt = (time: string, now: Date) => {
  const [hour, minute] = time.split(":").map(Number);
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const today = new Date(year, month, day, hour, minute);
  return today > now ? today : new Date(year, month, day + 1, hour, minute);
};

/** Opens a new event in Google Calendar, filled in. */
export const googleLink = (time: string, now = new Date()) => {
  const local = (date: Date) =>
    `${dayKey(date)}T${date.toTimeString().slice(0, 8)}`.replace(/[-:]/g, "");
  const start = firstAt(time, now);
  const end = new Date(start.getTime() + 10 * 60_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Say today's confession",
    details: HOME,
    dates: `${local(start)}/${local(end)}`,
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    recur: "RRULE:FREQ=DAILY",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
};

/** A file any other calendar can open. See api/reminder.ts. */
export const fileLink = (time: string, now = new Date()) =>
  `/api/reminder?from=${dayKey(firstAt(time, now))}&at=${time}`;
