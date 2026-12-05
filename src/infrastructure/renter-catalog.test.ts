import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./env", () => ({ readMongoConfig: () => ({ uri: "mongodb://127.0.0.1:27017" }) }));
const find = vi.hoisted(() => vi.fn());
vi.mock("./mongo", () => ({ getDatabase: async () => ({ collection: () => ({ find }) }) }));
import { readRenterCatalog } from "./renter-catalog";

it("queries only the configured broker's available synthetic seed rentals and projects no private fields", async () => {
  find.mockReturnValue({ sort: () => ({ limit: () => ({ toArray: async () => [{
    _id: 412, title: "Bangsar sample", area: "Bangsar", rent: 1350, beds: 1,
    address_hidden: "private", photos: ["private"], neighbourhood_summary: "Near cafés",
  }] }) }) });
  const [detail] = await readRenterCatalog("brk_07", "test-secret");
  expect(find.mock.calls[0]?.[0]).toMatchObject({ broker_id: "brk_07", synthetic: true, status: "available", transaction: "rent" });
  expect(detail).toMatchObject({ address: null, description: "Near cafés", card: { photo_refs: [], title: "Bangsar sample" } });
  expect(detail?.card.detail_ref).not.toContain("listing_412");
});
