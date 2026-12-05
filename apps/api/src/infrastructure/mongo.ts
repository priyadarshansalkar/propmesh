import "server-only";
import { MongoClient } from "mongodb";
import { readMongoConfig } from "./env";

let connection: Promise<MongoClient> | undefined;

async function connect(uri: string) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 2_000,
    timeoutMS: 2_000,
  });

  try {
    return await client.connect();
  } catch (error) {
    await client.close();
    throw error;
  }
}

export async function pingDatabase() {
  const { uri, database } = readMongoConfig();
  connection ??= connect(uri).catch((error: unknown) => {
    connection = undefined;
    throw error;
  });

  const client = await connection;
  await client.db(database).command({ ping: 1 });
}

export async function getDatabase() {
  const { uri, database } = readMongoConfig();
  connection ??= connect(uri).catch((error: unknown) => { connection = undefined; throw error; });
  return (await connection).db(database);
}
