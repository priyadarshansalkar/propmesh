import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { GET as health } from "./health/route";
import { GET as ready } from "./ready/route";
import { pingDatabase } from "../infrastructure/mongo";
import { readServerConfig } from "../infrastructure/env";

vi.mock("../infrastructure/mongo", () => ({ pingDatabase: vi.fn() }));
vi.mock("../infrastructure/env", () => ({ readServerConfig: vi.fn() }));

beforeEach(() => { vi.resetAllMocks(); vi.mocked(readServerConfig).mockReturnValue({} as never); });

describe("API probes", () => {
  it("reports liveness independently of database access", async () => {
    const response = health();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(pingDatabase).not.toHaveBeenCalled();
  });

  it("reports readiness after a successful ping", async () => {
    vi.mocked(pingDatabase).mockResolvedValue(undefined);
    const response = await ready();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ status: "ready" });
  });

  it("returns a generic failure when configuration or connectivity fails", async () => {
    vi.mocked(pingDatabase).mockRejectedValue(new Error("private diagnostic"));
    const response = await ready();
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ status: "unavailable" });
  });
});
