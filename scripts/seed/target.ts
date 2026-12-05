import { SeedUsageError } from "./diagnostics.ts";

const databases = { local: "propmesh_local", test: "propmesh_test", dev: "propmesh_dev", demo: "propmesh_demo" } as const;
export type SeedEnvironment = keyof typeof databases;

export function validateLoopbackUri(uri: string, database?: string): string {
  // Read the literal hostname before URL normalization. Do not allow DNS, SRV,
  // multiple hosts, replica discovery, proxies or arbitrary connection options.
  const literal = /^mongodb:\/\/(?:[^@/?#\\]*@)?(127\.0\.0\.1|localhost|\[::1\])(?::[0-9]+)?(?:\/|$)/.exec(uri);
  if (!literal || /[\\\s#]/.test(uri)) throw new SeedUsageError("Expected a local MongoDB URI");
  const url = new URL(uri);
  const path = url.pathname;
  if (path && path !== "/" && (database ? path !== "/" + database : !["/propmesh_local", "/propmesh_test"].includes(path))) {
    throw new SeedUsageError("MongoDB URI database differs from the confirmed target");
  }
  const allowed = [...url.searchParams.entries()];
  if (allowed.length > 1 || allowed.some(([key, value]) => key !== "authSource" || !["admin", database ?? ""].includes(value))) {
    throw new SeedUsageError("Unsupported local MongoDB URI option");
  }
  if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return url.href;
}

export function seedTarget<T extends SeedEnvironment>(environment: T, database: string) {
  if (databases[environment] !== database) throw new SeedUsageError("Seed environment and database do not match");
  return { environment, database };
}

export function localTarget(database: string, confirmation: string | undefined, env: NodeJS.ProcessEnv) {
  const target = seedTarget(database === "propmesh_test" ? "test" : "local", database);
  if (confirmation !== database || (env.APP_ENV && env.APP_ENV !== "local") ||
      (env.REDIS_PREFIX && env.REDIS_PREFIX !== "local:") || (env.MONGODB_DB && env.MONGODB_DB !== database)) {
    throw new SeedUsageError("Local seed target confirmation or environment mismatch");
  }
  return target;
}

export function cloudTarget(environment: "dev" | "demo", database: string, confirmation: string | undefined,
  env: NodeJS.ProcessEnv) {
  const target = seedTarget(environment, database);
  const requiredConfirmation = environment === "demo" ? "SEED-DEMO" : database;
  if (confirmation !== requiredConfirmation || env.APP_ENV !== environment ||
      env.MONGODB_DB !== database || env.REDIS_PREFIX !== environment + ":") {
    throw new SeedUsageError("Cloud seed environment or release confirmation mismatch");
  }
  const uri = env.F03_MONGODB_URI ?? env.MONGODB_URI;
  if (!uri) throw new SeedUsageError("Missing environment-scoped Atlas connection");
  const url = new URL(uri);
  if (url.protocol !== "mongodb+srv:" || !url.hostname.endsWith(".mongodb.net") || url.port || url.hash ||
      (url.pathname !== "" && url.pathname !== "/" && url.pathname !== "/" + database)) {
    throw new SeedUsageError("Atlas URI does not match the cloud seed target");
  }
  const allowed = new Set(["retryWrites", "w", "appName", "authSource"]);
  const keys = [...url.searchParams.keys()];
  if (new Set(keys).size !== keys.length || keys.some((key) => !allowed.has(key))) {
    throw new SeedUsageError("Unsupported Atlas URI option");
  }
  return { ...target, uri };
}
