import { mkdir, writeFile } from "node:fs/promises";
import { LeadMilestone, projectLead } from "@propmesh/contracts/lead";
import { sha256, type Canonical } from "./catalog.ts";

const ref = (kind: string, identity: string | number) =>
  "mock_" + kind + "_" + sha256(Buffer.from(kind + ":" + identity)).slice(0, 16);

export function projectMocks(seed: Canonical, brokerId: string) {
  const owner = seed.brokers.find((row) => row._id === brokerId);
  if (!owner) throw new Error("Unknown synthetic broker scope");
  const own = seed.listings.filter((row) => row.broker_id === brokerId);
  const historical = {
    leads: seed.requests.filter((row) => row.broker_id === brokerId),
    viewings: seed.viewings.filter((row) => row.broker_id === brokerId),
    shares: seed.shareRequests.filter((row) => row.renter_broker_id === brokerId || row.listing_broker_id === brokerId),
    notifications: seed.notifications.filter((row) => row.broker_id === brokerId),
  };

  const card = (row: Canonical["listings"][number]) => ({
    kind: "authorized" as const, detail_ref: ref("detail", row._id), title: row.title, area: row.area,
    beds: row.beds, rent: row.rent, relaxed_label: null, photo_refs: [],
  });
  const sample = own[0];
  if (!sample) throw new Error("Synthetic broker inventory is empty");
  const exact = own.filter((row) => row.area === sample.area && row.beds === sample.beds &&
    row.rent <= sample.rent && row.property_type === sample.property_type)
    .sort((a, b) => a.rent - b.rent || a._id - b._id).slice(0, 3);
  const partnerShare = historical.shares.find((row) =>
    row.renter_broker_id === brokerId && row.status === "pending");
  const partner = seed.listings.find((row) => row._id === partnerShare?.listing_id);
  const filters = (row: Canonical["listings"][number]) => ({
    area: row.area, budget_max: row.rent, bedrooms: row.beds, property_type: row.property_type,
    must_have: [], nice_to_have: [],
  });
  const message = { revision: 1, filters: filters(sample) };
  const renterExact = {
    ...message, message_id: ref("message", brokerId + ":exact"), cards: exact.map(card),
    presentation: { kind: "text", text: "Matching sample homes." },
  };
  const renterPending = partner && partnerShare ? {
    ...message, message_id: ref("message", brokerId + ":pending"), filters: filters(partner),
    presentation: { kind: "pending_review" },
    cards: [{
      kind: "pending", share_ref: ref("share", partnerShare._id), area: partner.area,
      beds: partner.beds, rent: partner.rent, relaxed_label: null,
    }],
  } : null;
  const dashboard = {
    synthetic: true,
    historical_only: true,
    broker: owner.name,
    placeholder: "mocks/assets/property-placeholder.webp",
    own_inventory: own.map((row) => ({ card: card(row), revision: 0, status: "available" })),
    summary: {
      own_inventory: own.length, leads: historical.leads.length,
      hot_leads: historical.leads.filter((row) => row.lead_score.band === "hot").length,
      viewings: historical.viewings.length,
      pending_approvals: historical.shares.filter((row) => row.status === "pending").length,
    },
    historical_examples: {
      leads: historical.leads.map((row) => ({
        request_ref: ref("historical_request", row._id),
        ...projectLead(row.lead_score.reasons.map((reason) => LeadMilestone.parse(reason))),
      })),
      viewings: historical.viewings.map((row) => ({
        viewing_ref: ref("historical_viewing", row._id), status: row.status,
        revision: row.revision, proposed_at: null,
      })),
      shares: historical.shares.map((row) => ({
        share_ref: ref("historical_share", row._id),
        direction: row.renter_broker_id === brokerId ? "outgoing" : "incoming",
        historical_status: row.status,
      })),
    },
    notifications: historical.notifications.map((row) => ({
      notification_ref: ref("notification", row._id),
      type: row.type === "VIEWING_REQUESTED" ? "viewing_created" : "share_requested",
      target_ref: ref(row.type === "VIEWING_REQUESTED" ? "historical_viewing" : "historical_share", row.entity_id), created_at: row.created_at, read_at: row.read_at,
    })),
  };
  const scenarios = {
    synthetic: true,
    mode: "mock_only",
    uc1: { exact: renterExact.message_id, pending: renterPending?.message_id ?? null,
      steps: ["Set area, beds and rent", "Show own exact matches", "Show pending partner card without media"] },
    uc2: { viewing_ref: ref("new_viewing", brokerId), status: "pending_verification", proposed_at: null, revision: 0,
      steps: ["Express interest", "Choose a future 30-minute slot from the injected clock", "Consent", "Remain pending until verified"] },
    uc3: { draft: {
      draft_ref: ref("draft", brokerId), revision: 0, status: "draft",
      fields: {
        property_type: "apartment", subtype: null, area: sample.area, exact_location: null,
        rent: null, beds: null, baths: null, furnished: null, floor_area_sqft: null,
        facing: null, available_from: null, facilities: [],
      },
      photo_refs: [], issues: ["Collect missing details before submitting for broker review."],
    }, steps: ["Open owner draft", "Collect missing details", "Submit for human review", "Publish only after authorized approval"] },
  };
  return { renterExact, renterPending, dashboard, scenarios };
}

export async function writeMocks(seed: Canonical) {
  const projection = projectMocks(seed, "brk_07");
  if (!projection.renterPending) throw new Error("Missing pending demo fixture");
  const files = {
    "renter/exact.json": projection.renterExact,
    "renter/pending.json": projection.renterPending,
    "agent/dashboard.json": projection.dashboard,
    "scenarios.json": projection.scenarios,
  };
  const output = new URL("../../mocks/", import.meta.url);
  for (const [name, value] of Object.entries(files)) {
    const path = new URL(name, output);
    await mkdir(new URL(".", path), { recursive: true });
    await writeFile(path, JSON.stringify(value, null, 2) + "\n");
  }
  return Object.keys(files);
}
