import { Filters } from "@propmesh/contracts/chat";
import { routes } from "@propmesh/contracts/routes";
import { z } from "zod";

export const formatNumber = new Intl.NumberFormat("en-MY").format;
export type RentalQuery = Record<string, string | string[] | undefined>;

export function rentalPhotoSource(detailRef: string, photoRef?: string) {
  if (!photoRef || !detailRef || [".", ".."].some((segment) => segment === detailRef || segment === photoRef)) return null;
  return routes.renterPhoto.path
    .replace("[detail_ref]", encodeURIComponent(detailRef))
    .replace("[photo_ref]", encodeURIComponent(photoRef));
}

export function rentalPhotoSources(detailRef: string, photoRefs: readonly string[]) {
  return photoRefs.map((ref) => rentalPhotoSource(detailRef, ref)).filter((src) => src !== null);
}

function queryInteger(value: RentalQuery[string], min: number, max: number) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}


export const furnishingLabels = {
  furnished: "Furnished", partial: "Partly furnished", unfurnished: "Unfurnished",
};

export function readRentalFilters(query: RentalQuery, availableAreas: readonly string[] = []) {
  return {
    ...Filters.parse({
      area: typeof query.area === "string" && query.area.trim().length <= 80
        ? availableAreas.find((area) => area.toLowerCase() === String(query.area).trim().toLowerCase()) ?? null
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
