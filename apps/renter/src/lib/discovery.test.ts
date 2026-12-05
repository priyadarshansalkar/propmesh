import { describe, expect, it } from "vitest";
import { browseRentals, readRentalFilters } from "./rentals.fixture";
import { rentalSearchParams } from "./rentals";

describe("expanded rental search", () => {
  it("combines minimum rent, bathrooms and furnishing", () => {
    const filters = readRentalFilters({ min: "2000", baths: "2", furnishing: "furnished" });
    expect(browseRentals(filters).map(({ detail_ref }) => detail_ref)).toEqual(["sample_mont_kiara"]);
  });

  it("retains validated filters when changing view and sort", () => {
    const filters = readRentalFilters({ area: "Bangsar", view: "list", sort: "rent-desc", pets: "1" });
    expect(rentalSearchParams(filters).toString()).toContain("area=Bangsar");
    expect(rentalSearchParams(filters).get("sort")).toBe("rent-desc");
    expect(rentalSearchParams(filters).get("view")).toBe("list");
    expect(rentalSearchParams(filters).get("pets")).toBe("1");
  });
});
