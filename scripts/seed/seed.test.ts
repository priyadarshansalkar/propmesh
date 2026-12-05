import { describe, expect, it } from "vitest";
import { loadCanonical, planCatalog } from "./catalog.ts";
import { cloudTarget, validateLoopbackUri, localTarget } from "./target.ts";
import { deployCatalog, verifyCatalog, type Deployment, type SeedRow, type SeedStore } from "./deploy.ts";
import { projectMocks } from "./mocks.ts";
import { planImages, prepareImage, publishMissingPrivateAssets, type PrivateBlobStore } from "./assets.ts";
import { sha256, type CatalogName } from "./catalog.ts";
import { ChatResponse } from "@propmesh/contracts/chat";
import { InventoryItem, Notification, Draft, Lead, Viewing } from "@propmesh/contracts/dtos";
import sharp from "sharp";
import { readFile } from "node:fs/promises";

describe("F03 seed", () => {
  it("requires explicit matching cloud release context and the DEMO confirmation", () => {
    const env = {
      APP_ENV: "demo", MONGODB_DB: "propmesh_demo", REDIS_PREFIX: "demo:",
      F03_MONGODB_URI: "mongodb+srv://synthetic.mongodb.net/propmesh_demo?retryWrites=true",
    };
    expect(cloudTarget("demo", "propmesh_demo", "SEED-DEMO", env).environment).toBe("demo");
    expect(() => cloudTarget("demo", "propmesh_demo", undefined, env)).toThrow();
    expect(() => cloudTarget("demo", "propmesh_demo", "SEED-DEMO", { ...env, APP_ENV: "dev" })).toThrow();
    expect(() => cloudTarget("demo", "propmesh_demo", "SEED-DEMO", {
      ...env, F03_MONGODB_URI: "mongodb+srv://synthetic.mongodb.net/propmesh_dev",
    })).toThrow();
  });

  it("plans stable catalog documents without active historical records", async () => {
    const canonical = await loadCanonical();
    const first = planCatalog(canonical);
    expect(first).toEqual(planCatalog(await loadCanonical()));
    expect(Object.fromEntries(Object.entries(first).map(([name, rows]) => [name, rows.length])))
      .toEqual({ brokers: 3, areas: 8, places: 32, listings: 32 });
    expect(first.listings.every((row) => row.available_from instanceof Date)).toBe(true);
    expect(first.listings.every((row) => Array.isArray(row.photos) && row.photos.length === 0)).toBe(true);
  });

  it("fails closed for Atlas, extra hosts, tunnel destinations and other databases", () => {
    expect(() => validateLoopbackUri("mongodb://127.0.0.1:27017")).not.toThrow();
    for (const uri of [
      "mongodb+srv://example.test/propmesh_local", "mongodb://127.0.0.1,example.test/propmesh_local",
      "mongodb://127.1:27017", "mongodb://127.0.0.1:27017/housing_agent",
      "mongodb://127.0.0.1:27017/?proxyHost=example.test", "mongodb://127.0.0.1:27017/?replicaSet=remote",
    ]) expect(() => validateLoopbackUri(uri)).toThrow();
    expect(() => localTarget("housing_agent", "housing_agent", {})).toThrow();
    expect(() => localTarget("propmesh_local", "propmesh_local", { APP_ENV: "dev" })).toThrow();
  });
});


function memoryStore() {
  const rows = new Map<CatalogName, Map<string | number, SeedRow>>();
  const ledger: Deployment[] = [];
  let failOnce = false;
  function table(name: CatalogName) {
    const existing = rows.get(name) ?? new Map();
    rows.set(name, existing);
    return existing;
  }
  const store: SeedStore = {
    async read(name, key) { return table(name).get(key) ?? null; },
    async insertOnce(name, row) {
      if (failOnce && name === "places") {
        failOnce = false;
        throw new Error("Injected interruption");
      }
      if (!table(name).has(row._id)) table(name).set(row._id, structuredClone(row));
    },
    async count(name, managedOnly) {
      return [...table(name).values()].filter((row) => !managedOnly || row.seed_source).length;
    },
    async record(entry) { ledger.push(entry); },
  };
  return { store, table, ledger, injectFailure() { failOnce = true; } };
}

it("recovers a partial catalog and preserves runtime edits on repeated deploy", async () => {
  const fixture = memoryStore();
  const catalog = planCatalog(await loadCanonical());
  fixture.injectFailure();
  await expect(deployCatalog(fixture.store, catalog, "test")).rejects.toThrow("Injected interruption");
  expect(fixture.ledger.map((row) => row.status)).toEqual(["applying", "partial"]);
  const counts = await deployCatalog(fixture.store, catalog, "test", () => new Date("2026-12-05T00:00:00Z"));
  expect(counts.listings).toEqual({ managed: 32, expected: 32, total: 32 });
  const listing = fixture.table("listings").get(catalog.listings[0]._id);
  if (!listing) throw new Error("missing test listing");
  listing.rent = 1800;
  listing.status = "unavailable";
  expect(await deployCatalog(fixture.store, catalog, "test")).toEqual(counts);
  expect(await verifyCatalog(fixture.store, catalog)).toEqual(counts);
  expect(listing).toMatchObject({ rent: 1800, status: "unavailable" });
  expect(new Set(fixture.ledger.map((entry) => entry._id)).size).toBe(1);
});

it("fails before a write on a foreign ID and detects reference drift", async () => {
  const fixture = memoryStore();
  const catalog = planCatalog(await loadCanonical());
  const row = catalog.listings[0];
  fixture.table("listings").set(row._id, { _id: row._id, rent: 1 });
  await expect(deployCatalog(fixture.store, catalog, "test")).rejects.toThrow("collision");
  expect(fixture.ledger).toHaveLength(0);
  expect(fixture.table("brokers").size).toBe(0);
  fixture.table("listings").delete(row._id);
  await deployCatalog(fixture.store, catalog, "test");
  const saved = fixture.table("listings").get(row._id);
  if (!saved) throw new Error("missing test listing");
  saved.broker_id = "different-broker";
  await expect(verifyCatalog(fixture.store, catalog)).rejects.toThrow("reference drift");
});

it("matches both portal contracts without exporting private or grant state", async () => {
  const source = await loadCanonical();
  const projection = projectMocks(source, "brk_07");
  expect(ChatResponse.parse(projection.renterExact).cards.length).toBeGreaterThan(0);
  const pending = ChatResponse.parse(projection.renterPending);
  expect(Object.keys(pending.cards[0]).sort()).toEqual(["area", "beds", "kind", "relaxed_label", "rent", "share_ref"]);
  expect(projection.dashboard.own_inventory).toHaveLength(source.listings.filter((row) => row.broker_id === "brk_07").length);
  projection.dashboard.own_inventory.forEach((row) => InventoryItem.parse(row));
  projection.dashboard.historical_examples.leads.forEach((row) => Lead.parse(row));
  projection.dashboard.historical_examples.viewings.forEach((row) => Viewing.parse(row));
  const targets = new Set([
    ...projection.dashboard.historical_examples.viewings.map((row) => row.viewing_ref),
    ...projection.dashboard.historical_examples.shares.map((row) => row.share_ref),
  ]);
  projection.dashboard.notifications.forEach((row) => {
    Notification.parse(row);
    expect(targets.has(row.target_ref)).toBe(true);
  });
  const { steps, ...viewing } = projection.scenarios.uc2;
  expect(steps).toContain("Remain pending until verified");
  expect(Viewing.parse(viewing).status).toBe("pending_verification");
  expect(Draft.parse(projection.scenarios.uc3.draft).status).toBe("draft");
  const serialized = JSON.stringify(projection);
  expect(serialized).not.toMatch(/address_hidden|display_name|phone_verified|broker_id|coordinates|public_url|whatsapp_opt_in/);
  expect(JSON.parse(await readFile(new URL("../../mocks/renter/exact.json", import.meta.url), "utf8")))
    .toEqual(projection.renterExact);
  expect(JSON.parse(await readFile(new URL("../../mocks/renter/pending.json", import.meta.url), "utf8")))
    .toEqual(projection.renterPending);
  expect(JSON.parse(await readFile(new URL("../../mocks/agent/dashboard.json", import.meta.url), "utf8")))
    .toEqual(projection.dashboard);
  expect(JSON.parse(await readFile(new URL("../../mocks/scenarios.json", import.meta.url), "utf8")))
    .toEqual(projection.scenarios);
});

it("prepares versioned WebP and publishes privately only when checksums agree", async () => {
  const source = await loadCanonical();
  const plan = planImages(source);
  expect(plan).toHaveLength(64);
  expect(plan.filter((row) => row.priority)).toHaveLength(14);
  const raster = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#999999" } }).png().toBuffer();
  let generated = 0;
  const provider = { async generateSyntheticImage() { generated++; return raster; } };
  await expect(prepareImage(plan[0], "1.0.0", provider)).rejects.toThrow("immutable");
  expect(generated).toBe(0);
  const asset = await prepareImage(plan[0], "1.1.0", provider);
  expect(asset.path).toMatch(/^images\/1\.1\.0\//);
  expect(asset.sha256).toBe(sha256(asset.bytes));
  expect(await sharp(asset.bytes).metadata()).toMatchObject({ format: "webp", width: 1200, height: 800 });
  let writes = 0;
  const checksums = new Map<string, string>();
  const blob: PrivateBlobStore = {
    async checksum(path) { return checksums.get(path) ?? null; },
    async putIfAbsent(path, bytes, options) {
      expect(options).toEqual({ access: "private", contentType: "image/webp", allowOverwrite: false, addRandomSuffix: false });
      writes++;
      checksums.set(path, sha256(bytes));
      return "created";
    },
  };
  await publishMissingPrivateAssets([asset], blob);
  await publishMissingPrivateAssets([asset], blob);
  expect(writes).toBe(1);
  checksums.set(asset.path, "wrong");
  await expect(publishMissingPrivateAssets([asset], blob)).rejects.toThrow("checksum conflict");
  await expect(publishMissingPrivateAssets([{ ...asset, sha256: "wrong" }], blob)).rejects.toThrow("immutable");
  expect(writes).toBe(1);
});

it("ships a small, local WebP placeholder outside the canonical fixtures", async () => {
  const placeholder = await readFile(new URL("../../mocks/assets/property-placeholder.webp", import.meta.url));
  expect(placeholder.length).toBeLessThan(10_000);
  expect(await sharp(placeholder).metadata()).toMatchObject({ format: "webp", width: 480, height: 320 });
});
