import { describe, expect, it } from "vitest";
import { confirm, getAsked } from "./confirm";

describe("confirm", () => {
  it("says whether they went ahead, and puts the question away", async () => {
    const answer = confirm({ title: "Delete this?", yes: "Delete" });
    expect(getAsked()?.title).toBe("Delete this?");
    getAsked()?.answer(true);
    await expect(answer).resolves.toBe(true);
    expect(getAsked()).toBeNull();
  });

  it("takes a newer question as a no to the one before", async () => {
    const first = confirm({ title: "First?", yes: "Yes" });
    const second = confirm({ title: "Second?", yes: "Yes" });
    await expect(first).resolves.toBe(false);
    expect(getAsked()?.title).toBe("Second?");
    getAsked()?.answer(false);
    await expect(second).resolves.toBe(false);
  });
});
