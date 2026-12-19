import { describe, expect, it } from "vitest";
import { firstNameOf } from "./account";

const from = (user_metadata?: Record<string, unknown>) =>
  firstNameOf({ id: "1", user_metadata });

describe("firstNameOf", () => {
  it("uses the given name, even when it's two words", () => {
    expect(from({ given_name: "Mary Jane", full_name: "Mary Jane Ade" })).toBe("Mary Jane");
  });

  it("takes the first word of a full name", () => {
    expect(from({ full_name: " Ọláṣadé  Bello" })).toBe("Ọláṣadé");
    expect(from({ name: "Ada" })).toBe("Ada");
  });

  it("is empty when the account doesn't say", () => {
    expect(from()).toBe("");
    expect(from({ full_name: "  ", given_name: 4 })).toBe("");
  });
});
