import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { collection, find } = vi.hoisted(() => ({ collection: vi.fn(), find: vi.fn() }));
vi.mock("./mongo", () => ({ getDatabase: async () => ({ collection }) }));
import { MongoPropertyVisibilityRepository } from "./property-visibility-repository";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it("reads canonical inventory with broker scope and projects renter fields without raw IDs or media", async () => {
  vi.stubEnv("SESSION_SECRET", "test-only-listing-reference-signing-key");
  collection.mockReturnValue({ find });
  find.mockReturnValue({ sort: () => ({ limit: () => ({ toArray: async () => [{
    _id: 412, broker_id: "brk_07", share: "network", status: "available",
    title: "Sample", area: "Bangsar", rent: 1350, beds: 1, baths: 2,
    floor_area_sqft: 620, furnished: "partly", available_from: new Date("2026-12-15T00:00:00Z"),
    address_hidden: "private", photos: ["private"],
  }] }) }) });

  const repository = new MongoPropertyVisibilityRepository();
  const rows = await repository.listAvailableForAgents(["brk_07"], { area: "Bangsar", budgetMax: 1500, bedrooms: 1 });
  expect(collection).toHaveBeenCalledWith("listings");
  expect(find).toHaveBeenCalledWith(expect.objectContaining({
    broker_id: { $in: ["brk_07"] }, status: "available", area: "Bangsar", beds: 1, rent: { $lte: 1500 },
  }), expect.anything());
  expect(rows).toEqual([{
    detailRef: expect.stringMatching(/^listing_[\w-]{43}$/), listingAgentId: "brk_07",
    title: "Sample", area: "Bangsar", rent: 1350, bedrooms: 1, bathrooms: 2, sizeSqft: 620,
    furnished: "partly", parking: null, petFriendly: null, amenities: [], availableFrom: "2026-12-15",
    status: "available", networkShareable: true, listingAgentName: null,
  }]);
});

it("skips MongoDB for an empty broker scope", async () => {
  expect(await new MongoPropertyVisibilityRepository().listAvailableForAgents([])).toEqual([]);
  expect(collection).not.toHaveBeenCalled();
});

it("does not use a broker-pair record to grant access to partner inventory", async () => {
  const repository = new MongoPropertyVisibilityRepository();
  expect(await repository.hasApprovedNetworkLink("brk_07", "brk_12")).toBe(false);
  expect(collection).not.toHaveBeenCalled();
});
