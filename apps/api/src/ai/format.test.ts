import { describe, expect, it } from "vitest";
import { cleanReply } from "./format";

describe("reply formatting", () => {
  it("splits long replies without truncating them", () => {
    const value = "a".repeat(4001);
    const parts = cleanReply(value);
    expect(parts).toHaveLength(2);
    expect(parts.join("")).toBe(value);
    expect(parts.every((part) => part.length <= 4000)).toBe(true);
  });
});
