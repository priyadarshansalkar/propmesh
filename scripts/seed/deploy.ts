import { isDeepStrictEqual } from "node:util";
import { MongoClient, type Db } from "mongodb";
import { catalogNames, dataset, manifestChecksum, seedVersion, type CatalogName, type planCatalog } from "./catalog.ts";
import { cloudTarget, validateLoopbackUri, type SeedEnvironment } from "./target.ts";

type Key = string | number;
export type SeedRow = { _id: Key } & Record<string, unknown>;
type Catalog = ReturnType<typeof planCatalog>;
type Counts = Record<string, { expected: number; managed: number; total: number }>;
export type Deployment = {
  _id: string; dataset: string; version: string; environment: SeedEnvironment; checksum: string;
  status: "applying" | "partial" | "complete"; counts?: Counts; applied_at?: Date;
};

const source = { dataset, version: seedVersion, checksum: manifestChecksum };

export interface SeedStore {
  read(name: CatalogName, key: Key): Promise<SeedRow | null>;
  insertOnce(name: CatalogName, document: SeedRow): Promise<void>;
  count(name: CatalogName, managedOnly: boolean): Promise<number>;
  record(entry: Deployment): Promise<void>;
}

function assertOwned(existing: SeedRow, expected: SeedRow, name: CatalogName) {
  const ownershipFields = name === "listings" ? ["broker_id", "area"] :
    name === "places" ? ["area"] : name === "areas" ? ["name"] : [];
  if (!isDeepStrictEqual(existing.seed_source, source) ||
      ownershipFields.some((key) => existing[key] !== expected[key])) {
    throw new Error("Seed ID collision or ownership/reference drift in " + name);
  }
}

export async function verifyCatalog(store: SeedStore, catalog: Catalog): Promise<Counts> {
  const result: Counts = {};
  for (const name of catalogNames) {
    for (const row of catalog[name]) {
      const existing = await store.read(name, row._id);
      if (!existing) throw new Error("Missing seed record in " + name);
      assertOwned(existing, row, name);
    }
    const [managed, total] = await Promise.all([store.count(name, true), store.count(name, false)]);
    if (managed !== catalog[name].length || total < managed) throw new Error("Seed count mismatch in " + name);
    result[name] = { expected: catalog[name].length, managed, total };
  }
  return result;
}

export async function deployCatalog(store: SeedStore, catalog: Catalog, environment: SeedEnvironment,
  now: () => Date = () => new Date()): Promise<Counts> {
  const entry = {
    _id: dataset + ":" + seedVersion + ":" + environment,
    dataset, version: seedVersion, environment, checksum: manifestChecksum,
  };
  // Preflight every ID before recording or modifying any collection.
  for (const name of catalogNames) {
    for (const row of catalog[name]) {
      const existing = await store.read(name, row._id);
      if (existing) assertOwned(existing, row, name);
    }
  }

  await store.record({ ...entry, status: "applying" });
  try {
    for (const name of catalogNames) {
      for (const row of catalog[name]) {
        await store.insertOnce(name, { ...row, seed_source: source });
      }
    }
    const counts = await verifyCatalog(store, catalog);
    await store.record({ ...entry, status: "complete", counts, applied_at: now() });
    return counts;
  } catch (error) {
    try {
      await store.record({ ...entry, status: "partial" });
    } catch {
      // A pending record and insert-only rows remain recoverable after connectivity is restored.
    }
    throw error;
  }
}

function mongoStore(db: Db): SeedStore {
  return {
    read: (name, key) => db.collection<SeedRow>(name).findOne({ _id: key }, {
      projection: { _id: 1, seed_source: 1, broker_id: 1, area: 1, name: 1 },
    }),
    async insertOnce(name, row) {
      const { _id, ...fields } = row;
      await db.collection<SeedRow>(name).updateOne(
        { _id, seed_source: source }, { $setOnInsert: fields }, { upsert: true },
      );
    },
    count: (name, managedOnly) => db.collection(name).countDocuments(managedOnly ? { seed_source: source } : {}),
    async record(entry) {
      const { _id, ...fields } = entry;
      const deployments = db.collection<Deployment>("seed_deployments");
      const identity = { _id, dataset: fields.dataset, environment: fields.environment,
        version: fields.version, checksum: fields.checksum };
      await deployments.updateOne(identity, { $setOnInsert: fields }, { upsert: true });
      await deployments.updateOne({ ...identity, status: { $ne: "complete" } }, { $set: fields });
    },
  };
}

async function withStore<T>(uri: string, database: string, local: boolean, operation: (store: SeedStore) => Promise<T>) {
  const client = new MongoClient(uri, {
    directConnection: local, writeConcern: { w: local ? 1 : "majority" }, ...!local && { tls: true },
    serverSelectionTimeoutMS: 3_000, timeoutMS: 6_000, retryWrites: false,
    mongodbLogComponentSeverities: { default: "off", command: "off", topology: "off", serverSelection: "off", connection: "off", client: "off" },
  });
  try {
    const db = client.db(database);
    await db.command({ ping: 1 });
    return await operation(mongoStore(db));
  } finally {
    await client.close();
  }
}

export function withLocalStore<T>(uri: string, database: string, operation: (store: SeedStore) => Promise<T>) {
  if (!["propmesh_local", "propmesh_test"].includes(database)) throw new Error("Invalid local database");
  return withStore(validateLoopbackUri(uri, database), database, true, operation);
}

export function withCloudStore<T>(environment: "dev" | "demo", database: string, confirmation: string | undefined,
  env: NodeJS.ProcessEnv, operation: (store: SeedStore) => Promise<T>) {
  const target = cloudTarget(environment, database, confirmation, env);
  return withStore(target.uri, target.database, false, operation);
}
