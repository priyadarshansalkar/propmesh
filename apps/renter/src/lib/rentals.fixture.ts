import { AuthorizedCard } from "@propmesh/contracts/chat";
import { z } from "zod";
import { readRentalFilters as parseFilters, type RentalFilters, type RentalQuery } from "./rentals";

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

export function readRentalFilters(query: RentalQuery) {
  return parseFilters(query, areas);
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
