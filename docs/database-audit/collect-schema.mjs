import { MongoClient } from "mongodb";
import { pathToFileURL } from "node:url";

const databaseName = "housing_agent";
const sampleLimit = 40;
const arrayLimit = 24;
const maxDepth = 10;
const maxTimeMS = 5_000;

// Suppress keys likely to be customer identifiers or serialized values.
function safeKey(key) {
  return key.length <= 80 &&
    /^[A-Za-z_$][A-Za-z0-9_.$-]*$/.test(key) &&
    !/[0-9]{5}|[a-f0-9]{24}/i.test(key);
}

function bsonType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (value instanceof Date) return "date";
  if (value instanceof RegExp) return "regex";
  if (typeof value !== "object") return typeof value;
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype
    ? "object"
    : prototype.constructor.name;
}

export async function summarize(documents) {
  const fields = new Map();
  const observed = new Map();
  let truncated = false;

  function visit(value, path, depth, seen) {
    if (depth > maxDepth) {
      truncated = true;
      return;
    }

    const type = bsonType(value);
    if (path) {
      if (!fields.has(path) && fields.size >= 2_000) {
        truncated = true;
        return;
      }
      if (!fields.has(path)) fields.set(path, new Set());
      fields.get(path).add(type);
      seen.add(path);
    }
    if (type === "array") {
      if (value.length > arrayLimit) truncated = true;
      for (const item of value.slice(0, arrayLimit)) visit(item, path + "[]", depth + 1, seen);
    }
    if (type === "object") {
      for (const key of Object.keys(value)) {
        if (safeKey(key)) visit(value[key], path ? path + "." + key : key, depth + 1, seen);
        else truncated = true;
      }
    }
  }

  let sampleSize = 0;
  for await (const document of documents) {
    sampleSize++;
    const seen = new Set();
    visit(document, "", 0, seen);
    for (const path of seen) observed.set(path, (observed.get(path) ?? 0) + 1);
  }

  return {
    sampleSize,
    truncated,
    fields: [...fields].sort(([a], [b]) => a.localeCompare(b)).map(([path, types]) => ({
      path,
      types: [...types].sort(),
      documentsObserved: observed.get(path),
      presence: observed.get(path) === sampleSize ? "all_sampled" : "some_sampled",
    })),
  };
}

// Match-expression literals and arbitrary validator strings can contain private data.
function validatorMetadata(value, depth = 0, parent = "") {
  if (depth > maxDepth) return "[depth limit]";
  if (Array.isArray(value)) return value.slice(0, 100).map((item) => validatorMetadata(item, depth + 1, parent));
  if (value && bsonType(value) === "object") {
    return Object.fromEntries(Object.entries(value).slice(0, 200).map(([key, item]) =>
      [safeKey(key) ? key : "[redacted key]", validatorMetadata(item, depth + 1, key)]));
  }
  if ((parent === "required" && typeof value === "string" && safeKey(value)) ||
      ((parent === "bsonType" || parent === "type") && typeof value === "string" &&
       /^(object|array|string|bool|boolean|date|int|long|double|decimal|number|null|objectId|binData|timestamp|regex|mixed|integer)$/.test(value))) return value;
  if (typeof value === "boolean" && parent === "additionalProperties") return value;
  return "[redacted " + bsonType(value) + "]";
}

function indexMetadata(index) {
  const keys = Object.entries(index.key);
  return {
    name: safeKey(index.name) ? index.name : "[redacted]",
    keys: keys.map(([key, value]) => [safeKey(key) ? key : "[redacted]", value]),
    unique: index.unique === true || (keys.length === 1 && keys[0][0] === "_id"),
    compound: keys.length > 1,
    ttlSeconds: index.expireAfterSeconds ?? null,
    sparse: index.sparse === true,
    hidden: index.hidden === true,
    partialFilter: index.partialFilterExpression ? validatorMetadata(index.partialFilterExpression) : null,
    collationLocale: index.collation?.locale ?? null,
  };
}

async function inspect(read) {
  try {
    return { status: "observed", value: await read() };
  } catch (error) {
    return { status: "unavailable", code: Number.isInteger(error?.code) ? error.code : null };
  }
}

async function collect(uri) {
  const client = new MongoClient(uri, {
    appName: "propmesh-schema-audit",
    serverSelectionTimeoutMS: 8_000,
    timeoutMS: 12_000,
    maxPoolSize: 1,
    readPreference: "primary",
    retryReads: false,
    monitorCommands: false,
    mongodbLogComponentSeverities: {
      default: "off",
      command: "off",
      topology: "off",
      serverSelection: "off",
      connection: "off",
      client: "off",
    },
  });
  try {
    const db = client.db(databaseName);
    const descriptions = await db.listCollections({}, { nameOnly: false }).toArray();
    const collections = [];
    for (const entry of descriptions) {
      const collection = db.collection(entry.name);
      const count = await inspect(() => collection.countDocuments({}, { maxTimeMS }));
      const sample = await inspect(async () => {
        const cursor = collection.aggregate([{ $sample: { size: sampleLimit } }], {
          maxTimeMS,
          batchSize: 5,
          promoteValues: false,
          allowDiskUse: false,
        });
        try {
          return await summarize(cursor);
        } finally {
          await cursor.close();
        }
      });
      const indexes = entry.type === "view"
        ? { status: "not_applicable", value: [] }
        : await inspect(async () => (await collection.listIndexes().toArray()).map(indexMetadata));
      collections.push({
        name: safeKey(entry.name) ? entry.name : "[redacted namespace]",
        type: entry.type,
        count,
        sample,
        indexes,
        validator: entry.options?.validator ? validatorMetadata(entry.options.validator) : null,
        validationLevel: entry.options?.validationLevel ?? null,
        validationAction: entry.options?.validationAction ?? null,
        collectionTtlSeconds: entry.options?.expireAfterSeconds ?? null,
        viewOn: safeKey(entry.options?.viewOn ?? "") ? entry.options.viewOn : null,
      });
    }
    return { status: "observed", database: databaseName, sampleLimit, arrayLimit, maxDepth, collections };
  } finally {
    await client.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const uri = process.env.AUDIT_MONGODB_URI;
  if (!uri) {
    console.error("Atlas audit blocked: AUDIT_MONGODB_URI is absent.");
    process.exitCode = 2;
  } else {
    try {
      console.log(JSON.stringify(await collect(uri), null, 2));
    } catch (error) {
      const code = Number.isInteger(error?.code) ? error.code : "unavailable";
      console.error("Atlas metadata read failed. Numeric server error code:", code);
      process.exitCode = 1;
    }
  }
}
