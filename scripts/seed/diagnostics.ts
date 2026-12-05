// Only construct this error with source-defined messages, never raw arguments or connection data.
export class SeedUsageError extends Error {}

export function seedFailureMessage(error: unknown): string {
  if (error instanceof SeedUsageError) return error.message;
  if (!(error instanceof Error)) return "Unexpected seed failure.";
  const code = "code" in error ? error.code : undefined;
  switch (code) {
    case "ERR_PARSE_ARGS_UNKNOWN_OPTION":
      return "Unknown option. Supported options are --dry-run, --db, --apply and --confirm.";
    case "ERR_PARSE_ARGS_INVALID_OPTION_VALUE":
      return "Invalid option value. --db and --confirm each require a value; --dry-run and --apply take no value.";
    case "ERR_INVALID_URL":
      return "The configured MongoDB connection string is invalid.";
  }
  if (error.name === "MongoServerSelectionError" || error.name === "MongoNetworkError") {
    return "Could not reach the configured MongoDB target. Check the server, loopback access and URI configuration.";
  }
  if (error.name === "MongoServerError") {
    return "MongoDB rejected the seed operation. Check target authorization and whether a seed ID is already in use.";
  }
  if (error.name === "ZodError") return "Canonical seed data did not match the expected schema.";
  return "Seed validation or deployment failed. Check seed:validate and the documented seed target configuration.";
}
