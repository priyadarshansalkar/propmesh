import listings from "../../../../seed/v1.0.0/listings.json";

export type Listing = (typeof listings)[number];

export function publicListing(listing: Listing) {
  return { detail_ref: `listing_${listing._id}`, title: listing.title, area: listing.area, rent: listing.rent, beds: listing.beds, property_type: listing.property_type, available_from: listing.available_from, furnished: listing.furnished };
}

export function findListing(ref: string) {
  const id = Number(ref.replace(/^listing_/, ""));
  return listings.find((listing) => listing._id === id);
}
