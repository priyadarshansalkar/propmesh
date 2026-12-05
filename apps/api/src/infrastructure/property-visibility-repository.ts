import "server-only";
import type { Filter, Sort } from "mongodb";
import { getDatabase } from "./mongo";
import type { PropertyRecord, PropertyVisibilityRepository, VisibilityCriteria } from "../domain/property-visibility";

type PropertyDocument = PropertyRecord & { _id?: string; listingAgentId: string; sharing?: { network?: boolean } };

export class MongoPropertyVisibilityRepository implements PropertyVisibilityRepository {
  async listAvailableForAgents(_agentIds: readonly string[], criteria?: VisibilityCriteria): Promise<readonly PropertyRecord[]> {
    const conditions: Record<string, unknown> = { status: "available" };
    if (criteria?.area) conditions.area = criteria.area;
    if (criteria?.budgetMax !== undefined) conditions.rent = { $lte: criteria.budgetMax };
    if (criteria?.bedrooms !== undefined) conditions.bedrooms = criteria.bedrooms;
    const sort: Sort = { rent: 1, _id: 1 };
    const documents = await (await getDatabase()).collection<PropertyDocument>("properties").find(conditions as Filter<PropertyDocument>).sort(sort).limit(50).toArray();
    return documents.map(({ _id, sharing, ...property }) => ({ ...property, detailRef: property.detailRef ?? String(_id), networkShareable: property.networkShareable || sharing?.network === true }));
  }

  async hasApprovedNetworkLink(agentId: string, listingAgentId: string): Promise<boolean> {
    if (agentId === listingAgentId) return true;
    const pairKey = [agentId, listingAgentId].sort().join(":");
    const link = await (await getDatabase()).collection<{ pairKey: string; status: string }>("network_links").findOne({ pairKey, status: "approved" });
    return link !== null;
  }
}
