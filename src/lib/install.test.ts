import { describe, expect, it } from "vitest";
import { installGuideFor, isSnoozed } from "./install";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1";
const IPAD =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const SAMSUNG =
  "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36";
const ANDROID_FIREFOX = "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0";
const OPERA =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 OPR/86.0.0.0";
const INSTAGRAM =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 358.0.0.0";
const MAC_CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

describe("installGuideFor", () => {
  it("knows iPhones and iPads, and which browser is on them", () => {
    expect(installGuideFor(IPHONE_SAFARI, 5)).toBe("ios-safari");
    expect(installGuideFor(IPHONE_CHROME, 5)).toBe("ios-other");
    expect(installGuideFor(IPAD, 5)).toBe("ios-safari");
  });

  it("knows the browsers on Android", () => {
    expect(installGuideFor(ANDROID_CHROME, 5)).toBe("android-chrome");
    expect(installGuideFor(SAMSUNG, 5)).toBe("android-samsung");
    expect(installGuideFor(ANDROID_FIREFOX, 5)).toBe("android-firefox");
    expect(installGuideFor(OPERA, 5)).toBe("android-other");
  });

  it("sends people in another app's browser to their own", () => {
    expect(installGuideFor(INSTAGRAM, 5)).toBe("in-app");
  });

  it("leaves computers to the browser's own install button", () => {
    expect(installGuideFor(MAC_CHROME, 0)).toBe("computer");
  });
});

describe("isSnoozed", () => {
  it("puts the offer off for two weeks after Not now", () => {
    expect(isSnoozed("2026-12-01", "2026-12-10")).toBe(true);
    expect(isSnoozed("2026-12-01", "2026-12-15")).toBe(false);
  });

  it("brings it back for those who turned it down before it came back", () => {
    expect(isSnoozed("1", "2026-12-10")).toBe(false);
    expect(isSnoozed("", "2026-12-10")).toBe(false);
  });
});
