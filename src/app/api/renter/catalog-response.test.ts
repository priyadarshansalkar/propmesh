import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const readRenterCatalog = vi.hoisted(() => vi.fn());
vi.mock("../../../infrastructure/renter-catalog", () => ({ readRenterCatalog }));
import { loadCanonical } from "../../../../scripts/seed/catalog";
import { POST } from "../auth/guest/session/route";
import { GET as getState } from "./state/route";
import { GET as getDetail } from "./properties/[detail_ref]/route";

const origin = "http://localhost:3000";

afterEach(() => {
  vi.unstubAllEnvs();
  readRenterCatalog.mockReset();
});

it("serves only public demo cards and matching details on Vercel without a session or database", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("APP_ENV", undefined);
  vi.stubEnv("SESSION_SECRET", undefined);
  vi.stubEnv("DEFAULT_AGENT_ID", undefined);
  vi.stubEnv("MONGODB_URI", undefined);
  const url = "https://demo.example.test/api/renter";
  const state = await getState(new Request(url + "/state"));
  expect(state.status).toBe(200);
  expect(state.headers.has("set-cookie")).toBe(false);
  const { cards } = await state.json();
  expect(cards).toHaveLength(8);
  expect(new Set(cards.map(({ detail_ref }: { detail_ref: string }) => detail_ref)).size).toBe(cards.length);

  const seed = await loadCanonical();
  const demoSources = seed.listings.filter((row) => row.broker_id === "brk_07" && row.status === "available" &&
    !seed.shareRequests.some((share) => share.listing_id === row._id));
  for (const card of cards) {
    expect(card).toEqual({
      kind: "authorized", detail_ref: expect.stringMatching(/^demo-/), title: expect.any(String),
      area: expect.any(String), beds: expect.any(Number), rent: expect.any(Number),
      relaxed_label: null, photo_refs: [],
    });
    const detail = await getDetail(new Request(url + "/properties/" + card.detail_ref), {
      params: Promise.resolve({ detail_ref: card.detail_ref }),
    });
    expect(detail.status).toBe(200);
    const payload = await detail.json();
    expect(payload).toEqual({ card, address: null, description: expect.any(String), revision: 0 });
    expect(demoSources.some((row) => row.area === card.area && row.title === card.title &&
      row.beds === card.beds && row.rent === card.rent && row.neighbourhood_summary === payload.description)).toBe(true);
  }
  expect((await getState(new Request(url + "/state?broker_id=brk_12"))).status).toBe(400);
  const unknown = await getDetail(new Request(url + "/properties/listing_412"), {
    params: Promise.resolve({ detail_ref: "listing_412" }),
  });
  expect(unknown.status).toBe(404);
  expect(readRenterCatalog).not.toHaveBeenCalled();
});

it("requires a valid guest cookie and keeps catalog reads scoped to the server-selected broker", async () => {
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("VERCEL", "0");
  vi.stubEnv("SESSION_SECRET", "synthetic-test-key-for-cookie-signing");
  vi.stubEnv("DEFAULT_AGENT_ID", "brk_07");
  vi.stubEnv("APP_ALLOWED_ORIGINS", origin);
  const request = (path: string, init?: RequestInit) => new Request(origin + "/api/" + path, init);
  const bootstrap = (source: string, body: string) => POST(request("auth/guest/session", {
    method: "POST", headers: { Origin: source, "Content-Type": "application/json" }, body,
  }));

  expect((await getState(request("renter/state"))).status).toBe(401);
  expect((await bootstrap("https://untrusted.example", "{}")).status).toBe(403);
  expect((await bootstrap(origin, '{"broker_id":"brk_12"}')).status).toBe(400);
  expect(readRenterCatalog).not.toHaveBeenCalled();

  const guest = await bootstrap(origin, "{}");
  expect(guest.status).toBe(200);
  const cookie = guest.headers.get("set-cookie")?.split(";")[0] ?? "";
  const init = { headers: { Cookie: cookie } };
  const card = { kind: "authorized", detail_ref: "opaque-1", title: "Sample", area: "Bangsar",
    beds: 1, rent: 1350, relaxed_label: null, photo_refs: [] };
  readRenterCatalog.mockResolvedValue([{ card, description: null, address: null, revision: 0 }]);
  const state = await getState(request("renter/state", init));
  expect(state.status).toBe(200);
  expect(state.headers.get("cache-control")).toBe("private, no-store");
  expect((await state.json()).cards).toEqual([card]);
  expect(readRenterCatalog.mock.calls[0]?.[0]).toBe("brk_07");
  expect((await getState(request("renter/state?broker_id=brk_12", init))).status).toBe(400);
  expect((await getState(request("renter/state", { headers: { Cookie: cookie + "x" } }))).status).toBe(401);

  for (const [ref, status] of [["opaque-1", 200], ["unknown", 404]] as const) {
    const detail = await getDetail(request(`renter/properties/${ref}`, init), { params: Promise.resolve({ detail_ref: ref }) });
    expect(detail.status).toBe(status);
  }
  readRenterCatalog.mockRejectedValue(new Error("database details"));
  const unavailable = await getState(request("renter/state", init));
  expect(unavailable.status).toBe(503);
  expect(await unavailable.text()).not.toContain("database details");
});
