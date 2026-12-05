import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { z } from "zod";

const root = new URL("../../seed/v1.0.0/", import.meta.url);
export const seedVersion = "1.0.0";
export const manifestChecksum = "cafa894b67066c497aca064a35df9d859faf3b43deb7c33094bc64700721e439";
export const dataset = "propmesh-kl-synthetic";
export const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const id = z.string().min(1);
const listingId = z.int().positive();
const synthetic = { synthetic: z.literal(true) };
const point = z.strictObject({
  type: z.literal("Point"),
  coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
});
const instant = z.iso.datetime();
const schemas = {
  brokers: z.array(z.strictObject({ _id: id, name: id, languages: z.array(z.literal("en")).min(1), office_hours: id, ...synthetic })),
  areas: z.array(z.strictObject({ name: id, aliases: z.array(id), center: point, nearby: z.array(id), ...synthetic })),
  places: z.array(z.strictObject({ _id: id, name: id, type: id, area: id, location: point, ...synthetic })),
  listings: z.array(z.strictObject({
    _id: listingId, broker_id: id, share: id, area: id, beds: z.int().nonnegative(), baths: z.int().nonnegative(),
    rent: z.int().positive(), furnished: id, facing: id.nullable(), floor: z.int().nullable(),
    main_road_m: z.number().nonnegative().nullable(), available_from: z.iso.date(), status: id, location: point,
    title: id, address_hidden: id, neighbourhood_summary: z.string(),
    city: z.literal("Kuala Lumpur"), transaction: z.literal("rent"), property_type: z.enum(["apartment", "landed"]),
    subtype: id, photos: z.array(z.never()).length(0), floor_area_sqft: z.number().positive().nullable(),
    quality: z.strictObject({ status: z.literal("seeded_sample") }), ...synthetic,
  })),
  contacts: z.array(z.strictObject({
    _id: id, broker_id: id, display_name: id,
    identities: z.strictObject({ phone_verified: z.literal(false), web_vids: z.array(z.never()).length(0) }),
    consent: z.strictObject({ whatsapp_opt_in: z.literal(false), opted_out_at: z.null() }),
    personas: z.array(z.strictObject({ type: id, source: z.literal("synthetic_fixture"), first_seen: instant })),
    created_at: instant, ...synthetic,
  })),
  requests: z.array(z.strictObject({
    _id: id, broker_id: id, contact_id: id, persona: id, status: id,
    filters: z.strictObject({ area: id, budget_max: z.int().positive(), bedrooms: z.int().nonnegative(), property_type: z.enum(["apartment", "landed"]) }),
    must_have: z.array(id), nice_to_have: z.array(id), lead_score: z.strictObject({
      value: z.int().min(0).max(100), band: z.enum(["cold", "warm", "hot"]), reasons: z.array(id),
    }), shown: z.array(z.never()).length(0), session_ids: z.array(z.never()).length(0),
    revision: z.int().nonnegative(), opened_at: instant, ...synthetic,
  })),
  viewings: z.array(z.strictObject({
    _id: id, broker_id: id, contact_id: id, request_id: id, listing_id: listingId,
    preferred_day: z.iso.date(), preferred_time: z.string().regex(/^\d{2}:\d{2}$/), status: id,
    verification: z.strictObject({ status: id, synthetic_only: z.literal(true) }),
    owner_availability: id, revision: z.int().nonnegative(), idempotency_key: id, created_at: instant, ...synthetic,
  })),
  share_requests: z.array(z.strictObject({
    _id: id, renter_broker_id: id, listing_broker_id: id, listing_id: listingId, request_id: id, session_id: z.null(),
    revision: z.int().nonnegative(), approvals: z.strictObject({ renter_broker: z.boolean(), listing_broker: z.boolean() }),
    status: id, expires_at: instant, created_at: instant, historical_only: z.literal(true), ...synthetic,
  })),
  notifications: z.array(z.strictObject({
    _id: id, broker_id: id, event_key: id, type: z.enum(["VIEWING_REQUESTED", "SHARE_REQUESTED"]), entity_id: id,
    created_at: instant, read_at: instant.nullable(), ...synthetic,
  })),
};
const manifestSchema = z.strictObject({
  dataset: z.literal(dataset), version: z.literal(seedVersion), synthetic: z.literal(true),
  asset_status: z.literal("planned_only"), counts: z.record(z.string(), z.int().nonnegative()),
  sha256: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
});
const imagesSchema = z.strictObject({
  version: z.literal(seedVersion), synthetic: z.literal(true), target_count: z.int().positive(),
  priority_listing_ids: z.array(listingId),
  listings: z.array(z.strictObject({
    listing_id: listingId, area: id, bedrooms: z.int().nonnegative(), furnishing: id,
    slots: z.array(z.strictObject({
      slot: z.enum(["cover", "secondary"]), scene: id, alt: id, path: id,
      sha256: z.null(), status: z.literal("planned"), prompt: id,
    })).length(2),
  })),
});

function check(condition: unknown, description: string): asserts condition {
  if (!condition) throw new Error(description);
}

function unique<Key, Row>(rows: readonly Row[], identify: (row: Row) => Key) {
  const map = new Map(rows.map((row) => [identify(row), row]));
  check(map.size === rows.length, "Duplicate canonical identifier");
  return map;
}

export async function loadCanonical() {
  const bytes = await readFile(new URL("manifest.json", root));
  check(sha256(bytes) === manifestChecksum, "Canonical manifest checksum mismatch");
  const manifest = manifestSchema.parse(JSON.parse(bytes.toString("utf8")));
  const expected = [...Object.keys(schemas).map((key) => key + ".json"), "image-manifest.json"].sort();
  const files = (await readdir(root)).filter((name) => name !== "manifest.json").sort();
  check(expected.join() === files.join() && expected.join() === Object.keys(manifest.sha256).sort().join(),
    "Canonical manifest coverage mismatch");

  async function rowFile<T>(name: string, schema: z.ZodType<T>): Promise<T> {
    const payload = await readFile(new URL(name, root));
    check(sha256(payload) === manifest.sha256[name], "Canonical payload checksum mismatch");
    return schema.parse(JSON.parse(payload.toString("utf8")));
  }

  const [brokers, areas, places, listings, contacts, requests, viewings, shareRequests, notifications, images] =
    await Promise.all([
      rowFile("brokers.json", schemas.brokers), rowFile("areas.json", schemas.areas),
      rowFile("places.json", schemas.places), rowFile("listings.json", schemas.listings),
      rowFile("contacts.json", schemas.contacts), rowFile("requests.json", schemas.requests),
      rowFile("viewings.json", schemas.viewings), rowFile("share_requests.json", schemas.share_requests),
      rowFile("notifications.json", schemas.notifications), rowFile("image-manifest.json", imagesSchema),
    ]);
  const counts = {
    brokers: brokers.length, areas: areas.length, places: places.length, listings: listings.length,
    apartments: listings.filter((row) => row.property_type === "apartment").length,
    landed: listings.filter((row) => row.property_type === "landed").length,
    contacts: contacts.length, requests: requests.length, viewings: viewings.length,
    share_requests: shareRequests.length, notifications: notifications.length,
    image_slots: images.listings.reduce((count, row) => count + row.slots.length, 0),
  };
  check(Object.entries(counts).every(([key, count]) => manifest.counts[key] === count), "Canonical counts mismatch");

  const byBroker = unique(brokers, (row) => row._id);
  const byArea = unique(areas, (row) => row.name);
  const byListing = unique(listings, (row) => row._id);
  const byContact = unique(contacts, (row) => row._id);
  const byRequest = unique(requests, (row) => row._id);
  const byViewing = unique(viewings, (row) => row._id);
  const byShare = unique(shareRequests, (row) => row._id);
  unique(places, (row) => row._id);
  unique(notifications, (row) => row._id);
  unique(notifications, (row) => row.broker_id + ":" + row.event_key);

  check(areas.every((row) => row.nearby.every((name) => byArea.has(name))) &&
    places.every((row) => byArea.has(row.area)) &&
    listings.every((row) => byArea.has(row.area) && byBroker.has(row.broker_id) &&
      !row.neighbourhood_summary.includes("NOTE TO AI")), "Invalid catalog reference");
  check(contacts.every((row) => byBroker.has(row.broker_id)) && requests.every((row) =>
    byContact.get(row.contact_id)?.broker_id === row.broker_id && byArea.has(row.filters.area)), "Invalid contact/request scope");
  check(viewings.every((row) => {
    const request = byRequest.get(row.request_id);
    return request?.broker_id === row.broker_id && request.contact_id === row.contact_id && byListing.has(row.listing_id);
  }), "Invalid viewing reference");
  check(shareRequests.every((row) => row.listing_broker_id !== row.renter_broker_id &&
    byRequest.get(row.request_id)?.broker_id === row.renter_broker_id &&
    byListing.get(row.listing_id)?.broker_id === row.listing_broker_id), "Invalid collaboration reference");
  check(notifications.every((row) => row.type === "VIEWING_REQUESTED"
    ? byViewing.get(row.entity_id)?.broker_id === row.broker_id
    : byShare.get(row.entity_id)?.listing_broker_id === row.broker_id ||
      byShare.get(row.entity_id)?.renter_broker_id === row.broker_id), "Invalid notification scope");
  const imageIndex = unique(images.listings, (row) => row.listing_id);
  check(imageIndex.size === byListing.size && images.target_count === counts.image_slots &&
    new Set(images.priority_listing_ids).size === images.priority_listing_ids.length &&
    images.priority_listing_ids.every((listing) => imageIndex.has(listing)) &&
    images.listings.every((row) => {
      const listing = byListing.get(row.listing_id);
      return listing?.area === row.area && listing.beds === row.bedrooms && listing.furnished === row.furnishing &&
        new Set(row.slots.map(({ slot }) => slot)).size === 2 &&
        row.slots.every(({ slot, path }) => path === `images/${row.listing_id}/${slot}.webp`);
    }), "Invalid image manifest");
  return { counts, brokers, areas, places, listings, contacts, requests, viewings, shareRequests, notifications, images };
}

export const catalogNames = ["brokers", "areas", "places", "listings"] as const;
export type CatalogName = (typeof catalogNames)[number];
export type Canonical = Awaited<ReturnType<typeof loadCanonical>>;

export function planCatalog(source: Canonical) {
  return {
    brokers: source.brokers,
    areas: source.areas.map((row) => ({ _id: row.name, ...row })),
    places: source.places,
    listings: source.listings.map((row) => ({ ...row, available_from: new Date(row.available_from + "T00:00:00.000Z") })),
  };
}
