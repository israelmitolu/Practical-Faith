import { expect, it } from "vitest";
import { readAnswer } from "./google";

const pending = JSON.stringify({ state: "abc", nonce: "n1" });

it("takes the token that answers what was asked", () => {
  expect(readAnswer("#state=abc&id_token=a.b.c&authuser=0", pending)).toEqual({
    token: "a.b.c",
    nonce: "n1",
  });
});

it("refuses one that nobody here asked for", () => {
  for (const kept of [null, "", "{", "{}", JSON.stringify({ state: "other", nonce: "n1" })]) {
    expect(readAnswer("#state=abc&id_token=a.b.c", kept), String(kept)).toBe("failed");
  }
  expect(readAnswer("#state=&id_token=a.b.c", JSON.stringify({ state: "", nonce: "n" }))).toBe(
    "failed"
  );
});

it("notices when they changed their mind", () => {
  expect(readAnswer("#error=access_denied&state=abc", pending)).toBe("failed");
});

it("leaves other addresses alone", () => {
  for (const hash of ["", "#", "#moved=%7B%7D", "#state=abc", "#id_token=a.b.c"]) {
    expect(readAnswer(hash, pending), hash).toBeNull();
  }
});
