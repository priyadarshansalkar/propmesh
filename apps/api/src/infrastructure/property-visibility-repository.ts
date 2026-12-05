import "server-only";
import { createHmac } from "node:crypto";
import type { Filter } from "mongodb";
import { z } from "zod";
import { getDatabase } from "./mongo";
import type { PropertyRecord, PropertyVisibilityRepository, VisibilityCriteria } from "../domain/property-visibility";

const listingDocument = z.object({
  _id: z.int().positive(),
  broker_id: z.string().min(1),
  share: z.enum(["private", "network"]),
  status: z.literal("available"),
  title: z.string().max(160),
  area: z.string().min(1).max(80),
  rent: z.int().positive(),
  beds: z.int().nonnegative(),
  baths: z.int().nonnegative(),
  floor_area_sqft: z.number().positive().nullish(),
  furnished: z.string().max(80).nullish(),
  available_from: z.union([z.date(), z.iso.date()]).nullish(),
});

type ListingDocument = z.output<typeof listingDocument> & {
  city: string;
  transaction: string;
  property_type: string;
};

export class MongoPropertyVisibilityRepository implements PropertyVisibilityRepository {
  async listAvailableForAgents(brokerIds: readonly string[], criteria?: VisibilityCriteria): Promise<readonly PropertyRecord[]> {
    if (brokerIds.length === 0) return [];

    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) throw new Error("Listing references require a configured SESSION_SECRET");

    const filter: Filter<ListingDocument> = {
      broker_id: { $in: brokerIds },
      city: "Kuala Lumpur",
      transaction: "rent",
      property_type: { $in: ["apartment", "landed"] },
      status: "available",
    };
    if (criteria?.area) filter.area = criteria.area;
    if (criteria?.budgetMax !== undefined) filter.rent = { $lte: criteria.budgetMax };
    if (criteria?.bedrooms !== undefined) filter.beds = criteria.bedrooms;

    const documents = await (await getDatabase()).collection<ListingDocument>("listings").find(filter, {
      projection: {
        _id: 1, broker_id: 1, share: 1, status: 1, title: 1, area: 1, rent: 1, beds: 1,
        baths: 1, floor_area_sqft: 1, furnished: 1, available_from: 1,
      },
    }).sort({ rent: 1, _id: 1 }).limit(50).toArray();

    return documents.map((document) => {
      const row = listingDocument.parse(document);
      const reference = createHmac("sha256", secret).update(JSON.stringify(["listing", row.broker_id, row._id])).digest("base64url");
      return {
        detailRef: `listing_${reference}`,
        listingAgentId: row.broker_id,
        title: row.title, area: row.area, rent: row.rent, bedrooms: row.beds, bathrooms: row.baths,
        sizeSqft: row.floor_area_sqft == null ? null : Math.round(row.floor_area_sqft) || null,
        furnished: row.furnished ?? null,
        parking: null, petFriendly: null, amenities: [],
        availableFrom: row.available_from instanceof Date ? row.available_from.toISOString().slice(0, 10) : row.available_from ?? null,
        status: row.status, networkShareable: row.share === "network", listingAgentName: null,
      };
    });
  }

  async hasApprovedNetworkLink(brokerId: string, listingBrokerId: string): Promise<boolean> {
    // Partner access requires request-scoped approvals. This repository only resolves own inventory.
    return brokerId === listingBrokerId;
  }
}
