import { spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

function runLocal(...args: string[]) {
  const scratch = mkdtempSync(join(tmpdir(), "propmesh-seed-cli-"));
  const stdout = join(scratch, "stdout");
  const stderr = join(scratch, "stderr");
  const out = openSync(stdout, "w");
  const err = openSync(stderr, "w");
  try {
    // Regular files work where the sandbox denies captured child-process pipes.
    const run = spawnSync("npm", ["run", "seed:local", "--", ...args], {
      cwd: new URL("../../", import.meta.url),
      stdio: ["ignore", out, err],
      timeout: 10_000,
      env: {
        ...process.env,
        APP_ENV: "demo",
        MONGODB_DB: "housing_agent",
        REDIS_PREFIX: "demo:",
        F03_MONGODB_URI: "mongodb://synthetic:DO_NOT_ECHO_SEED_CREDENTIAL@invalid.test/",
      },
    });
    if (run.error) throw run.error;
    return { status: run.status, stdout: readFileSync(stdout, "utf8"), stderr: readFileSync(stderr, "utf8") };
  } finally {
    closeSync(out);
    closeSync(err);
    rmSync(scratch, { recursive: true, force: true });
  }
}

it("accepts the exact npm dry run without reading MongoDB configuration", () => {
  const run = runLocal("--dry-run");
  expect(run.status, run.stderr).toBe(0);
  const plan = JSON.parse(run.stdout.slice(run.stdout.indexOf("{")));
  expect(plan).toMatchObject({
    mode: "dry-run", environment: "local", database: "propmesh_local",
    counts: { brokers: 3, areas: 8, places: 32, listings: 32 },
  });
  expect(plan.total_documents).toBe(75);
  expect(run.stderr).toBe("");
  expect(run.stdout).not.toContain("DO_NOT_ECHO_SEED_CREDENTIAL");
});

it("keeps the earlier explicit database form and permits the isolated test plan", () => {
  expect(runLocal("--db", "propmesh_local").status).toBe(0);
  const run = runLocal("--dry-run", "--db", "propmesh_test");
  expect(run.status, run.stderr).toBe(0);
  expect(JSON.parse(run.stdout.slice(run.stdout.indexOf("{")))).toMatchObject({
    mode: "dry-run", environment: "test", database: "propmesh_test", total_documents: 75,
  });
});

it("rejects mixed modes, missing write targets, and foreign databases", () => {
  const cases = [
    { args: ["--dry-run", "--apply", "--db", "propmesh_local"], message: "cannot be combined" },
    { args: ["--apply"], message: "An explicit database is required" },
    { args: ["--dry-run", "--db", "housing_agent"], message: "Seed environment and database do not match" },
    { args: ["--apply", "--db", "propmesh_local", "--confirm", "propmesh_local"], message: "confirmation or environment mismatch" },
  ];
  for (const { args, message } of cases) {
    const run = runLocal(...args);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain(message);
    expect(run.stdout).not.toContain('"mode"');
    expect(run.stderr).not.toContain("DO_NOT_ECHO_SEED_CREDENTIAL");
  }
}, 15_000);

it("explains unknown and missing options without echoing raw arguments or env secrets", () => {
  const unknown = runLocal("--DO_NOT_ECHO_SEED_CREDENTIAL");
  expect(unknown.status).toBe(1);
  expect(unknown.stderr).toContain("Unknown option");
  expect(unknown.stderr).not.toContain("DO_NOT_ECHO_SEED_CREDENTIAL");
  const missing = runLocal("--db");
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain("require a value");
});
