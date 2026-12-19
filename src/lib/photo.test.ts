import { describe, expect, it } from "vitest";
import { isPhoto } from "./avatar";
import { fitCrop } from "./photo";

describe("cropping a photo", () => {
  const wide = { width: 400, height: 200 };

  it("starts anywhere and stays inside", () => {
    expect(fitCrop(wide, { x: 0, y: 0, zoom: 1 })).toEqual({ x: 0.25, y: 0.5, zoom: 1 });
    expect(fitCrop(wide, { x: 2, y: 2, zoom: 2 })).toEqual({ x: 0.875, y: 0.75, zoom: 2 });
  });

  it("never shows more than the photo, or a few blurry pixels", () => {
    expect(fitCrop(wide, { x: 0.5, y: 0.5, zoom: 0.1 }).zoom).toBe(1);
    expect(fitCrop(wide, { x: 0.5, y: 0.5, zoom: 99 }).zoom).toBe(4);
  });
});

describe("telling a photo from a drawn avatar", () => {
  it("only takes a JPEG held in the address", () => {
    expect(isPhoto("data:image/jpeg;base64,/9j/4AAQ+A==")).toBe(true);
    for (const other of [
      "",
      "ab12cd34",
      "2:ab12cd34",
      "https://example.com/a.jpg",
      "data:image/svg+xml;base64,PHN2Zz4=",
      'data:image/jpeg;base64,AA" onerror="alert(1)',
    ]) {
      expect(isPhoto(other)).toBe(false);
    }
  });
});
