import { describe, expect, it } from "vitest";
import { GET } from "../../api/reminder";
import { HOME } from "./address";
import { fileLink, googleLink } from "./reminder";

const now = new Date(2026, 11, 31, 8, 30);
const ask = (path: string) => GET(new Request(HOME + path));

describe("fileLink", () => {
  it("starts today if the time is still to come, and tomorrow if not", () => {
    expect(fileLink("21:00", now)).toBe("/api/reminder?from=2026-12-31&at=21:00");
    expect(fileLink("07:00", now)).toBe("/api/reminder?from=2027-01-01&at=07:00");
    expect(fileLink("08:30", now)).toBe("/api/reminder?from=2027-01-01&at=08:30");
  });
});

describe("googleLink", () => {
  it("repeats daily, and can run past midnight", () => {
    const params = new URL(googleLink("23:55", now)).searchParams;
    expect(params.get("dates")).toBe("20261231T235500/20270101T000500");
    expect(params.get("recur")).toBe("RRULE:FREQ=DAILY");
    expect(params.get("details")).toBe(HOME);
  });
});

describe("the calendar file", () => {
  it("is an event that repeats daily and rings on time", async () => {
    const response = ask(fileLink("07:05", now));
    expect(response.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    const text = await response.text();
    const lines = text.split("\r\n");
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(lines.every((line) => line.length <= 75)).toBe(true);
    expect(lines).toContain("DTSTART:20270101T070500");
    expect(lines).toContain("RRULE:FREQ=DAILY");
    expect(lines).toContain("TRIGGER:PT0M");
    expect(lines).toContain(`URL:${HOME}`);
    expect(lines.some((line) => /^DTSTAMP:\d{8}T\d{6}Z$/.test(line))).toBe(true);
  });

  it("turns down anything that isn't a day and a time", () => {
    for (const query of [
      "",
      "?from=2026-12-31",
      "?from=2026-02-30&at=07:00",
      "?from=2026-13-01&at=07:00",
      "?from=2026-12-31&at=24:00",
      "?from=2026-12-31&at=07:00%0D%0AATTENDEE:x",
      "?from=2026-12-31%0D%0AX:y&at=07:00",
    ]) {
      expect(ask(`/api/reminder${query}`).status).toBe(400);
    }
  });
});
