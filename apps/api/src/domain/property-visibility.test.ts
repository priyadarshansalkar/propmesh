import { describe, expect, it } from "vitest";
import { PropertyVisibilityService, type PropertyRecord } from "./property-visibility";

const base: PropertyRecord = { detailRef: "listing_own", listingAgentId: "agent_a", title: "Own home", area: "Bangsar", rent: 2000, bedrooms: 2, bathrooms: 2, sizeSqft: 900, furnished: "fully", parking: 1, petFriendly: true, amenities: ["pool"], availableFrom: "2026-12-15", status: "available", networkShareable: false, listingAgentName: "Aisyah" };
const network: PropertyRecord = { ...base, detailRef: "listing_network", listingAgentId: "agent_b", title: "Partner home", networkShareable: true };

function service(properties: readonly PropertyRecord[], approved: readonly string[] = []) {
  return new PropertyVisibilityService({
    async listAvailableForAgents() { return properties; },
    async hasApprovedNetworkLink(_agent, listingAgent) { return approved.includes(listingAgent); },
  });
}

describe("property visibility", () => {
  it("returns own stock and approved shareable network stock", async () => {
    const result = await service([base, network], ["agent_b"]).visibleProperties({ renterId: "renter_a", assignedAgentId: "agent_a" });
    expect(result.map((item) => item.detail_ref)).toEqual(["listing_own", "listing_network"]);
  });

  it("hides pending, revoked, unshareable, reserved, and rented stock", async () => {
    const hiddenNetwork = { ...network, detailRef: "listing_pending", networkShareable: true };
    const unshareable = { ...network, detailRef: "listing_unshareable", networkShareable: false };
    const reserved = { ...base, detailRef: "listing_reserved", status: "reserved" as const };
    const rented = { ...base, detailRef: "listing_rented", status: "rented" as const };
    const result = await service([hiddenNetwork, unshareable, reserved, rented]).visibleProperties({ renterId: "renter_a", assignedAgentId: "agent_a" });
    expect(result).toEqual([]);
  });

  it("resolves unknown, malformed, and forbidden refs identically", async () => {
    const target = { renterId: "renter_a", assignedAgentId: "agent_a" };
    const visibility = service([base]);
    expect(await visibility.resolveDetail(target, "listing_missing")).toBeNull();
    expect(await visibility.resolveDetail(target, "raw_1")).toBeNull();
    expect(await visibility.resolveDetail(target, "listing_network")).toBeNull();
  });

  it("returns renter-safe DTOs without internal fields", async () => {
    const result = await service([base]).visibleProperties({ renterId: "renter_a", assignedAgentId: "agent_a" });
    expect(result[0]).not.toHaveProperty("listingAgentId");
    expect(result[0]).not.toHaveProperty("networkShareable");
    expect(result[0]).not.toHaveProperty("phone");
  });
});
