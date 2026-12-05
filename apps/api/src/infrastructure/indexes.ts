import type { Db, IndexDescription } from "mongodb";

export const indexPlan: Readonly<Record<string, readonly IndexDescription[]>> = {
  users: [{ name: "wa_id_unique", key: { waId: 1 }, unique: true }, { name: "role_status", key: { role: 1, status: 1 } }, { name: "assigned_agent", key: { assignedAgentId: 1 }, sparse: true }],
  properties: [{ name: "property_search", key: { status: 1, city: 1, area: 1, rentMyr: 1, bedrooms: 1 } }, { name: "agent_status", key: { listingAgentId: 1, status: 1 } }, { name: "network_search", key: { "sharing.network": 1, status: 1, area: 1 } }, { name: "location_2dsphere", key: { location: "2dsphere" } }, { name: "property_text", key: { title: "text", area: "text", amenities: "text", description: "text" }, weights: { title: 5, area: 5, amenities: 2, description: 1 } }],
  viewing_slots: [{ name: "property_start_unique", key: { propertyId: 1, start: 1 }, unique: true }, { name: "property_status_start", key: { propertyId: 1, status: 1, start: 1 } }, { name: "agent_start_status", key: { agentId: 1, start: 1, status: 1 } }, { name: "slot_expiry", key: { expireAt: 1 }, expireAfterSeconds: 0 }],
  viewings: [{ name: "renter_status_start", key: { renterId: 1, status: 1, start: -1 } }, { name: "approver_status_requested", key: { "approvals.agentId": 1, status: 1, requestedAt: -1 } }, { name: "property_start", key: { propertyId: 1, start: 1 } }, { name: "confirmed_slot_unique", key: { slotId: 1 }, unique: true, partialFilterExpression: { status: "confirmed" } }, { name: "reminders", key: { status: 1, reminderSentAt: 1, start: 1 } }],
  conversations: [{ name: "wa_id_unique", key: { waId: 1 }, unique: true }, { name: "user_sparse", key: { userId: 1 }, sparse: true }, { name: "last_inbound", key: { lastInboundAt: -1 } }],
  messages: [{ name: "conversation_history", key: { conversationId: 1, createdAt: -1 } }, { name: "wa_message_sparse_unique", key: { waMessageId: 1 }, unique: true, sparse: true }, { name: "message_expiry", key: { createdAt: 1 }, expireAfterSeconds: 30 * 24 * 60 * 60 }],
  processed_events: [{ name: "wa_message_unique", key: { waMessageId: 1 }, unique: true }, { name: "event_expiry", key: { createdAt: 1 }, expireAfterSeconds: 7 * 24 * 60 * 60 }],
  rate_limits: [{ name: "rate_key_unique", key: { key: 1 }, unique: true }, { name: "rate_expiry", key: { expiresAt: 1 }, expireAfterSeconds: 0 }],
  network_links: [{ name: "pair_unique", key: { pairKey: 1 }, unique: true }, { name: "agents_status", key: { agentIds: 1, status: 1 } }],
  audit_log: [{ name: "entity_at", key: { entityType: 1, entityId: 1, at: -1 } }, { name: "actor_at", key: { actorId: 1, at: -1 } }],
};

export async function ensureIndexes(db: Db): Promise<void> {
  for (const [collectionName, indexes] of Object.entries(indexPlan)) await db.collection(collectionName).createIndexes([...indexes]);
}
