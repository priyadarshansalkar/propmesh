import { describe, expect, it } from "vitest";
import { browseRentals, readRentalFilters } from "./rentals.fixture";
import { rentalPhotoSource, rentalPhotoSources } from "./rentals";

describe("rental photo source", () => {
  it("keeps opaque references inside the same-origin photo route", () => {
    expect(rentalPhotoSource("listing/a", "photo?b")).toBe("/api/renter/properties/listing%2Fa/photos/photo%3Fb");
  });

  it("does not generate a URL for missing photos or path navigation segments", () => {
    expect(rentalPhotoSource("listing")).toBeNull();
    expect(rentalPhotoSource("listing", "..")).toBeNull();
  });

  it("keeps valid photos in listing order and leaves an empty list for the local fallback", () => {
    expect(rentalPhotoSources("listing", ["..", "first", "second"])).toEqual([
      "/api/renter/properties/listing/photos/first",
      "/api/renter/properties/listing/photos/second",
    ]);
    expect(rentalPhotoSources("listing", [])).toEqual([]);
  });
});

describe("rental browse", () => {
  it("combines neighbourhood, budget, property type and bedrooms", () => {
    const filters = readRentalFilters({ area: "Bangsar", budget: "1450", type: "apartment", beds: "1" });
    expect(browseRentals(filters).map((listing) => listing.detail_ref)).toEqual(["listing_412", "listing_388"]);
  });

  it("returns an empty list for a valid search with no matches", () => {
    expect(browseRentals(readRentalFilters({ area: "Bangsar", type: "landed" }))).toEqual([]);
  });

  it("ignores unrecognized and repeated query values", () => {
    expect(readRentalFilters({ area: ["Bangsar", "KLCC"], budget: "-1", type: "shop", beds: "1.5" }))
      .toMatchObject({ area: null, budget_max: null, property_type: null, bedrooms: null });
  });
});
