import { MongoClient, type IndexDescription } from "mongodb";
import { indexPlan } from "../apps/api/src/infrastructure/indexes.ts";

const args = new Set(process.argv.slice(2));
const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;
if (!uri || !databaseName) throw new Error("MONGODB_URI and MONGODB_DB are required");
if ((process.env.NODE_ENV === "production" || process.env.APP_ENV === "production") && !args.has("--allow-production")) {
  throw new Error("Refusing production index migration without --allow-production");
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
try {
  await client.connect();
  const db = client.db(databaseName);
  const summary: { collection: string; created: string[]; existing: string[] }[] = [];
  for (const [collectionName, definitions] of Object.entries(indexPlan)) {
    const collection = db.collection(collectionName);
    const existing = new Set((await collection.listIndexes().toArray()).map((index) => index.name).filter((name): name is string => Boolean(name)));
    const created: string[] = [];
    const alreadyThere: string[] = [];
    for (const definition of definitions as readonly IndexDescription[]) {
      if (existing.has(definition.name ?? "")) { alreadyThere.push(definition.name ?? ""); continue; }
      if (args.has("--dry-run")) { created.push(definition.name ?? ""); continue; }
      await collection.createIndex(definition.key, { name: definition.name, unique: definition.unique, sparse: definition.sparse, expireAfterSeconds: definition.expireAfterSeconds, partialFilterExpression: definition.partialFilterExpression, weights: definition.weights });
      created.push(definition.name ?? "");
    }
    summary.push({ collection: collectionName, created, existing: alreadyThere });
  }
  console.log(JSON.stringify({ database: databaseName, dryRun: args.has("--dry-run"), summary }, null, 2));
} finally {
  await client.close();
}
