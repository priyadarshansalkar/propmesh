import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";

describe("production fixture boundary", () => {
  it("keeps seed fixture imports out of API production source", () => {
    const source = resolve(import.meta.dirname, "../");
    const files: string[] = [];
    const visit = (directory: string) => { for (const entry of readdirSync(directory)) { const path = resolve(directory, entry); if (statSync(path).isDirectory()) visit(path); else if (/\.(ts|tsx)$/.test(path)) files.push(path); } };
    visit(source);
    const fixturePath = ["seed", "v1.0.0"].join("/");
    expect(files.every((file) => !readFileSync(file, "utf8").includes(fixturePath))).toBe(true);
  });
});
