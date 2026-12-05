import { parseArgs } from "node:util";
import { loadCanonical, planCatalog, dataset, seedVersion, manifestChecksum } from "./catalog.ts";
import { SeedUsageError, seedFailureMessage } from "./diagnostics.ts";
import { writeMocks } from "./mocks.ts";
import { localTarget, seedTarget } from "./target.ts";

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      db: { type: "string" },
      confirm: { type: "string" },
      apply: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  });
  if (positionals.length !== 1) throw new SeedUsageError("Expected exactly one seed command.");
  const [command] = positionals;
  if (!["validate", "mocks", "local", "dev", "demo", "verify", "images", "integration"].includes(command)) {
    throw new SeedUsageError("Unknown seed command.");
  }
  if (values["dry-run"] && values.apply) throw new SeedUsageError("--dry-run and --apply cannot be combined.");
  const deploymentCommand = ["local", "dev", "demo"].includes(command);
  if ((values["dry-run"] && !deploymentCommand) || (values.apply && !deploymentCommand && command !== "integration")) {
    throw new SeedUsageError("This command does not accept the requested seed mode.");
  }
  if (command === "integration" && (!values.apply || values.db !== "propmesh_test")) {
    throw new SeedUsageError("Integration requires --apply --db propmesh_test --confirm propmesh_test.");
  }

  const seed = await loadCanonical();
  const catalog = planCatalog(seed);
  const counts = Object.fromEntries(Object.entries(catalog).map(([name, rows]) => [name, rows.length]));
  const release = { dataset, version: seedVersion, checksum: manifestChecksum };
  if (command === "validate") return { ...release, validated: seed.counts, payloadChecksums: 10 };
  if (command === "mocks") return { ...release, written: await writeMocks(seed) };
  if (command === "images") {
    const { planImages } = await import("./assets.ts");
    const plan = planImages(seed);
    return { ...release, mode: "plan-only", total: plan.length, priority: plan.filter((row) => row.priority).length };
  }

  const database = values.db ?? (command === "local" && !values.apply ? "propmesh_local" : undefined);
  if (!database) throw new SeedUsageError("An explicit database is required (--db).");
  const environment = command === "dev" || command === "demo" ? command :
    database === "propmesh_test" ? "test" : "local";
  const target = seedTarget(environment, database);
  if (deploymentCommand && !values.apply) {
    const total_documents = Object.values(counts).reduce((total, count) => total + count, 0);
    return { ...release, ...target, mode: "dry-run", counts, total_documents };
  }

  const { deployCatalog, verifyCatalog, withCloudStore, withLocalStore } = await import("./deploy.ts");
  if (command === "dev" || command === "demo") {
    const deployed = await withCloudStore(command, target.database, values.confirm, process.env,
      (store) => deployCatalog(store, catalog, command));
    return { ...release, ...target, mode: "catalog-only", counts: deployed };
  }
  const confirmed = localTarget(target.database, values.confirm, process.env);
  const uri = process.env.F03_MONGODB_URI ?? process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/";
  const result = await withLocalStore(uri, confirmed.database, async (store) => {
    if (command === "verify") return verifyCatalog(store, catalog);
    if (command !== "integration") return deployCatalog(store, catalog, confirmed.environment);

    // Interrupt after the first real upsert so the retry exercises a partial catalog.
    const interruption = new Error("Injected transient interruption");
    let writeAttempts = 0;
    try {
      await deployCatalog({
        ...store,
        async insertOnce(name, row) {
          if (++writeAttempts === 2) throw interruption;
          await store.insertOnce(name, row);
        },
      }, catalog, confirmed.environment);
      throw new Error("Integration did not interrupt");
    } catch (error) {
      if (error !== interruption) throw error;
    }
    const first = await deployCatalog(store, catalog, confirmed.environment);
    const retry = await deployCatalog(store, catalog, confirmed.environment);
    if (JSON.stringify(first) !== JSON.stringify(retry)) throw new Error("Local integration count drift");
    return retry;
  });
  return { ...release, ...target, mode: command, counts: result };
}

main().then((result) => console.log(JSON.stringify(result, null, 2))).catch((error: unknown) => {
  console.error("F03 seed operation failed: " + seedFailureMessage(error));
  process.exitCode = 1;
});
