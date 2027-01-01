import { expect, it } from "vitest";
import { turnOf } from "./turn";

it("comes from the side a tab is on", () => {
  expect(turnOf("/", "/bible")).toBe("right");
  expect(turnOf("/profile", "/explore")).toBe("left");
});

it("turns the pages of the Bible the way a book does", () => {
  expect(turnOf("/bible/john/3", "/bible/john/4")).toBe("right");
  expect(turnOf("/bible/john/1", "/bible/luke/24")).toBe("left");
  expect(turnOf("/bible/genesis/50", "/bible/exodus/1")).toBe("right");
});

it("goes further in, and comes out again", () => {
  expect(turnOf("/explore", "/explore/peace")).toBe("up");
  expect(turnOf("/bible", "/bible/john/3")).toBe("up");
  expect(turnOf("/bible/john/3", "/bible")).toBe("back");
  expect(turnOf("/profile", "/settings")).toBe("up");
});
