import { MongoClient } from "mongodb";

const args = process.argv.slice(2);
const value = (name) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined; };
const collectionName = value("--collection") ?? "users";
const userId = value("--user-id");
const waId = value("--wa-id");
const confirm = value("--confirm");
const uri = process.env.MONGODB_URI;
const database = process.env.MONGODB_DB;

if (!uri || !database) throw new Error("MONGODB_URI and MONGODB_DB are required");
if (process.env.NODE_ENV === "production" || process.env.APP_ENV === "production") throw new Error("Refusing to modify a production database");
if (!userId && !waId) throw new Error("Provide --user-id or --wa-id");
if (confirm !== "DELETE") throw new Error('Destructive action requires --confirm DELETE');
if (!/^[A-Za-z0-9_.:@+\-]{1,160}$/.test(collectionName)) throw new Error("Invalid collection name");

const filter = userId ? { _id: userId } : { waId };
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
try {
  await client.connect();
  const collection = client.db(database).collection(collectionName);
  const result = await collection.deleteMany(filter);
  console.log(JSON.stringify({ collection: collectionName, deletedCount: result.deletedCount }));
} finally {
  await client.close();
}
