import { expect, it } from "vitest";
import { apiOrigin } from "./api-origin";

it("uses the local API by default", () => {
  expect(apiOrigin(undefined, false)).toBe("http://localhost:3000");
});

it("requires an explicit HTTPS target for hosted builds", () => {
  expect(() => apiOrigin(undefined, true)).toThrow();
  expect(() => apiOrigin("http://localhost:3000", true)).toThrow();
  expect(apiOrigin("https://api.example.test/", true)).toBe("https://api.example.test");
});

it.each([
  "https://example.test/api",
  "https://user@example.test",
  "https://example.test/?",
  "https://example.test/#",
  "https://example.test/a/..",
  "http://example.test",
  "file:///tmp/api",
  "https://example.test\\",
])("rejects invalid API origins (%s)", (value) => {
  expect(() => apiOrigin(value, false)).toThrow();
});
