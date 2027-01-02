import { describe, expect, it } from "vitest";
import { skyAt } from "./sky";

const at = (hour: number, minute = 0) => skyAt(new Date(2027, 0, 2, hour, minute));

describe("skyAt", () => {
  it("goes by the clock", () => {
    const phases = [0, 5, 6, 8, 12, 18, 20, 23].map((hour) => at(hour).phase);
    expect(phases).toEqual(["night", "night", "dawn", "day", "day", "dusk", "night", "night"]);
  });

  it("carries the sun, then the moon, from one side to the other", () => {
    for (const hours of [[6, 9, 12, 15, 19], [20, 23]]) {
      const places = hours.map((hour) => at(hour).along);
      expect(places).toEqual([...places].sort((a, b) => a - b));
    }
    expect(at(4).along).toBeGreaterThan(at(23).along);
    for (let hour = 0; hour < 24; hour++) {
      expect(at(hour).along).toBeGreaterThanOrEqual(0);
      expect(at(hour).along).toBeLessThanOrEqual(1);
    }
  });

  it("has the real moon", () => {
    // A total lunar eclipse needs a full moon, and a total solar eclipse a new one.
    const full = skyAt(new Date(Date.UTC(2025, 2, 14, 6, 59))).moon;
    const fresh = skyAt(new Date(Date.UTC(2024, 3, 8, 18, 18))).moon;
    expect(Math.abs(full - 0.5)).toBeLessThan(0.03);
    expect(Math.min(fresh, 1 - fresh)).toBeLessThan(0.03);
  });
});
