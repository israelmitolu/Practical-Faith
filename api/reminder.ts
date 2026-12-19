/*
 * A calendar event that repeats every day, as a file. Phones only offer to add one that
 * comes from a server. Nothing is stored. Vercel runs this file by itself, so it can't
 * import from src.
 */

const HOME = "https://faith.mitolu.dev";

const isDay = (value: string) => {
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(time) &&
    new Date(time).toISOString().startsWith(value)
  );
};
const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d+/g, "");

/** Such as /api/reminder?from=2026-12-20&at=07:00 */
export function GET(request: Request) {
  const params = new URL(request.url, HOME).searchParams;
  const from = params.get("from") ?? "";
  const at = params.get("at") ?? "";
  if (!isDay(from) || !isTime(at)) {
    return new Response("Needs a day and a time", { status: 400 });
  }

  const event = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Practical Faith//Daily reminder//EN",
    "BEGIN:VEVENT",
    // Always the same, so adding it again moves the reminder instead of doubling it.
    "UID:daily-reminder@faith.mitolu.dev",
    `DTSTAMP:${stamp(new Date())}`,
    // No time zone: 7 in the morning is 7 wherever someone wakes up.
    `DTSTART:${from.replace(/-/g, "")}T${at.replace(":", "")}00`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:Say today's confession",
    `DESCRIPTION:${HOME}`,
    `URL:${HOME}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Say today's confession",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");

  return new Response(event, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="daily-reminder.ics"',
      "Cache-Control": "no-store",
    },
  });
}
