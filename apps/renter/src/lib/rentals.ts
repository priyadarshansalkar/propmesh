import { AuthorizedCard, Filters } from "@propmesh/contracts/chat";
import { z } from "zod";

const Rental = AuthorizedCard.extend({
  property_type: z.enum(["apartment", "landed"]),
  baths: z.int().positive(),
  sqft: z.int().positive(),
  image: z.string().startsWith("/renter/"),
  summary: z.string(),
  furnishing: z.enum(["furnished", "partial", "unfurnished"]),
  parking: z.int().nonnegative(),
  pets: z.boolean(),
  amenities: z.array(z.string()),
  added: z.iso.date(),
  moveIn: z.iso.date(),
});

export const rentals = Rental.array().parse([
  { kind: "authorized", detail_ref: "listing_412", title: "The Bangsar Apartment", area: "Bangsar", rent: 1350, beds: 1, baths: 1, sqft: 620, property_type: "apartment", image: "/renter/apartment.jpg", summary: "A one-bedroom apartment on a residential lane, with a bright living area and neighbourhood cafés nearby.", furnishing: "partial", parking: 1, pets: false, amenities: ["Air conditioning", "Covered parking"], added: "2026-11-20", moveIn: "2026-12-15", relaxed_label: null, photo_refs: [] },
  { kind: "authorized", detail_ref: "sample_mont_kiara", title: "Mont Kiara Residence", area: "Mont Kiara", rent: 3200, beds: 2, baths: 2, sqft: 1080, property_type: "apartment", image: "/renter/condo.jpg", summary: "A two-bedroom condominium with an open living area and wide windows.", furnishing: "furnished", parking: 2, pets: true, amenities: ["Swimming pool", "Gymnasium", "Balcony", "Covered parking"], added: "2026-12-02", moveIn: "2026-12-15", relaxed_label: null, photo_refs: [] },
  { kind: "authorized", detail_ref: "sample_damansara", title: "The Damansara Terrace", area: "Damansara Heights", rent: 5800, beds: 4, baths: 3, sqft: 2450, property_type: "landed", image: "/renter/terrace.jpg", summary: "A two-storey terrace home with shaded outdoor space and four bedrooms.", furnishing: "unfurnished", parking: 2, pets: true, amenities: ["Private garden", "Covered parking"], added: "2026-11-28", moveIn: "2027-01-01", relaxed_label: null, photo_refs: [] },
  { kind: "authorized", detail_ref: "listing_388", title: "Bangsar Courtyard", area: "Bangsar", rent: 1450, beds: 1, baths: 1, sqft: 680, property_type: "apartment", image: "/renter/condo.jpg", summary: "A one-bedroom home close to local shops and the main road.", furnishing: "furnished", parking: 0, pets: false, amenities: ["Air conditioning", "Balcony"], added: "2026-11-29", moveIn: "2026-12-20", relaxed_label: null, photo_refs: [] },
  { kind: "authorized", detail_ref: "listing_95", title: "Bangsar Garden Suite", area: "Bangsar", rent: 1500, beds: 1, baths: 1, sqft: 710, property_type: "apartment", image: "/renter/apartment.jpg", summary: "A compact home with a separate bedroom and space to work from home.", furnishing: "partial", parking: 1, pets: true, amenities: ["Air conditioning", "Covered parking"], added: "2026-11-24", moveIn: "2027-01-01", relaxed_label: null, photo_refs: [] },
]);

export const areas = [...new Set(rentals.map(({ area }) => area))];
export const formatNumber = new Intl.NumberFormat("en-MY").format;
export type RentalQuery = Record<string, string | string[] | undefined>;

function queryInteger(value: RentalQuery[string], min: number, max: number) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}


export const furnishingLabels = {
  furnished: "Furnished", partial: "Partly furnished", unfurnished: "Unfurnished",
};

export function readRentalFilters(query: RentalQuery) {
  return {
    ...Filters.parse({
      area: typeof query.area === "string"
        ? areas.find((area) => area.toLowerCase() === String(query.area).trim().toLowerCase()) ?? null
        : null,
      budget_max: queryInteger(query.budget, 1, 100000),
      bedrooms: queryInteger(query.beds, 0, 20),
      property_type: query.type === "apartment" || query.type === "landed" ? query.type : null,
      must_have: [],
      nice_to_have: [],
    }),
    min: queryInteger(query.min, 1, 100000),
    baths: queryInteger(query.baths, 1, 20),
    sqft: queryInteger(query.sqft, 1, 20000),
    furnishing: query.furnishing === "furnished" || query.furnishing === "partial" || query.furnishing === "unfurnished" ? query.furnishing : null,
    parking: query.parking === "1",
    pets: query.pets === "1",
    moveIn: z.iso.date().safeParse(query.moveIn).data ?? null,
    view: query.view === "list" || query.view === "map" ? query.view : "grid",
    sort: query.sort === "rent-asc" || query.sort === "rent-desc" || query.sort === "newest" ? query.sort : "featured",
  } as const;
}

export type RentalFilters = ReturnType<typeof readRentalFilters>;

export function rentalSearchParams(filters: RentalFilters) {
  const params = new URLSearchParams();
  const fields = {
    area: filters.area, budget: filters.budget_max, type: filters.property_type, beds: filters.bedrooms,
    min: filters.min, baths: filters.baths, sqft: filters.sqft, furnishing: filters.furnishing,
    parking: filters.parking ? "1" : null, pets: filters.pets ? "1" : null, moveIn: filters.moveIn,
    view: filters.view === "grid" ? null : filters.view, sort: filters.sort === "featured" ? null : filters.sort,
  };
  for (const [key, value] of Object.entries(fields)) {
    if (value !== null) params.set(key, String(value));
  }
  return params;
}

export function browseRentals(filters: RentalFilters) {
  const matches = rentals.filter((listing) =>
    (filters.area === null || listing.area === filters.area) &&
    (filters.budget_max === null || listing.rent <= filters.budget_max) &&
    (filters.bedrooms === null || listing.beds === filters.bedrooms) &&
    (filters.property_type === null || listing.property_type === filters.property_type) &&
    (filters.min === null || listing.rent >= filters.min) &&
    (filters.baths === null || listing.baths >= filters.baths) &&
    (filters.sqft === null || listing.sqft >= filters.sqft) &&
    (filters.furnishing === null || listing.furnishing === filters.furnishing) &&
    (!filters.parking || listing.parking > 0) &&
    (!filters.pets || listing.pets) &&
    (filters.moveIn === null || listing.moveIn <= filters.moveIn));

  if (filters.sort === "rent-asc") return matches.sort((a, b) => a.rent - b.rent);
  if (filters.sort === "rent-desc") return matches.sort((a, b) => b.rent - a.rent);
  if (filters.sort === "newest") return matches.sort((a, b) => b.added.localeCompare(a.added));
  return matches;
}
