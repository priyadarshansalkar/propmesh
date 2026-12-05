import { z } from "zod";

export const renterPropertyView = z.strictObject({
  detail_ref: z.string().regex(/^listing_[A-Za-z0-9_-]{1,64}$/),
  title: z.string().max(160),
  area: z.string().min(1).max(80),
  rent: z.number().int().positive(),
  bedrooms: z.number().int().nonnegative(),
  bathrooms: z.number().int().nonnegative(),
  size_sqft: z.number().int().positive().nullable(),
  furnished: z.string().max(80).nullable(),
  parking: z.number().int().nonnegative().nullable(),
  pet_friendly: z.boolean().nullable(),
  amenities: z.array(z.string().max(80)).max(30),
  available_from: z.string().nullable(),
  listing_agent_name: z.string().max(160).nullable(),
});

export type RenterPropertyView = z.output<typeof renterPropertyView>;
export type Renter = Readonly<{ renterId: string; assignedAgentId: string }>;
export type VisibilityCriteria = Readonly<{ area?: string; budgetMax?: number; bedrooms?: number }>;
export type PropertyRecord = Readonly<{
  detailRef: string;
  listingAgentId: string;
  title: string;
  area: string;
  rent: number;
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number | null;
  furnished: string | null;
  parking: number | null;
  petFriendly: boolean | null;
  amenities: readonly string[];
  availableFrom: string | null;
  status: "available" | "reserved" | "rented";
  networkShareable: boolean;
  listingAgentName: string | null;
}>;

export interface PropertyVisibilityRepository {
  listAvailableForAgents(agentIds: readonly string[], criteria?: VisibilityCriteria): Promise<readonly PropertyRecord[]>;
  hasApprovedNetworkLink(agentId: string, listingAgentId: string): Promise<boolean>;
}

export function createPropertyVisibilityService(repository: PropertyVisibilityRepository) {
  return new PropertyVisibilityService(repository);
}

export class PropertyVisibilityService {
  constructor(private readonly repository: PropertyVisibilityRepository) {}

  async visibleProperties(renter: Renter, criteria?: VisibilityCriteria): Promise<readonly RenterPropertyView[]> {
    const candidates = await this.repository.listAvailableForAgents([renter.assignedAgentId], criteria);
    const views: RenterPropertyView[] = [];
    for (const property of candidates) {
      const own = property.listingAgentId === renter.assignedAgentId;
      const network = property.networkShareable && await this.repository.hasApprovedNetworkLink(renter.assignedAgentId, property.listingAgentId);
      if (!own && !network) continue;
      if (property.status !== "available") continue;
      views.push(renterPropertyView.parse({
        detail_ref: property.detailRef, title: property.title, area: property.area, rent: property.rent,
        bedrooms: property.bedrooms, bathrooms: property.bathrooms, size_sqft: property.sizeSqft,
        furnished: property.furnished, parking: property.parking, pet_friendly: property.petFriendly,
        amenities: [...property.amenities], available_from: property.availableFrom, listing_agent_name: property.listingAgentName,
      }));
    }
    return views;
  }

  async resolveDetail(renter: Renter, detailRef: string): Promise<RenterPropertyView | null> {
    if (!/^listing_[A-Za-z0-9_-]{1,64}$/.test(detailRef)) return null;
    const visible = await this.visibleProperties(renter);
    return visible.find((property) => property.detail_ref === detailRef) ?? null;
  }
}
