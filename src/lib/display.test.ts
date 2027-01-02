import { expect, it } from "vitest";
import { PAGE_RANGE, sizeIn, TEXT_RANGE } from "./display";

it("keeps a saved size, whatever it is, inside what can be chosen", () => {
  expect(sizeIn(TEXT_RANGE, "0.75")).toBe(0.75);
  expect(sizeIn(TEXT_RANGE, "1.45")).toBe(1.45);
  expect(sizeIn(TEXT_RANGE, "0.1")).toBe(0.75);
  expect(sizeIn(PAGE_RANGE, 9)).toBe(2);
  // From before it was a slider.
  expect(sizeIn(PAGE_RANGE, 0.925)).toBe(0.95);
  for (const nothing of ["", undefined, "large", "-1", "0"]) expect(sizeIn(TEXT_RANGE, nothing)).toBe(1);
});
