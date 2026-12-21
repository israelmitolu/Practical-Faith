import { describe, expect, it } from "vitest";
import { describeDevice } from "./feedback";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const PIXEL =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

describe("describeDevice", () => {
  it("names the kind of phone and browser, and whether it's installed", () => {
    expect(describeDevice(IPHONE, 5, true)).toBe("iPhone or iPad, Safari, installed");
    expect(describeDevice(PIXEL, 5, false)).toBe("Android, Chrome");
  });

  it("says no more than that about a computer", () => {
    expect(describeDevice(MAC, 0, false)).toBe("A computer");
  });
});
