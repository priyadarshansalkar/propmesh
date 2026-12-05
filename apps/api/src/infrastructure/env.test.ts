import { describe, expect, it } from "vitest";
import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { parseServerConfig, readScriptMongoConfig } from "./env";

const base = { NODE_ENV: "development", MONGODB_URI: "mongodb://localhost:27017/app", MONGODB_DB: "app", OPENAI_API_KEY: "key", OPENAI_MODEL: "model", WHATSAPP_TOKEN: "token", WHATSAPP_PHONE_NUMBER_ID: "60123456789", WHATSAPP_API_VERSION: "v21.0", WEBHOOK_VERIFY_TOKEN: "verify", CRON_SECRET: "short", DEFAULT_AGENT_ID: "usr_agent" };

describe("environment validation", () => {
  it("reports several missing variables without values", () => {
    expect(() => parseServerConfig({ NODE_ENV: "development" })).toThrow(/MONGODB_URI.*MONGODB_DB.*OPENAI_API_KEY/);
  });
  it("requires a configured model id and accepts defaults", () => {
    expect(() => parseServerConfig({ ...base, OPENAI_MODEL: " " })).toThrow(/OPENAI_MODEL/);
    expect(parseServerConfig(base).MAX_AGENT_STEPS).toBe(5);
    expect(parseServerConfig(base).RELAX_RENT_PCT).toBe(10);
  });
  it("applies production security requirements", () => {
    expect(() => parseServerConfig({ ...base, NODE_ENV: "production" })).toThrow(/WHATSAPP_APP_SECRET.*CRON_SECRET/);
    expect(() => parseServerConfig({ ...base, NODE_ENV: "production", WHATSAPP_APP_SECRET: "secret", CRON_SECRET: "x".repeat(32) })).not.toThrow();
  });
  it("allows scripts to validate Mongo-only configuration", () => {
    expect(readScriptMongoConfig({ MONGODB_URI: base.MONGODB_URI, MONGODB_DB: base.MONGODB_DB })).toEqual({ MONGODB_URI: base.MONGODB_URI, MONGODB_DB: base.MONGODB_DB });
  });
});
