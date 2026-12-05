// Reviewable F02 index plan. Importing this module performs no database I/O.
type Index = Readonly<{
  name: string;
  key: Readonly<Record<string, 1 | -1 | "2dsphere">>;
  unique?: true;
  expireAfterSeconds?: 0;
  partialFilterExpression?: Readonly<Record<string, unknown>>;
}>;

export const indexPlan = {
  listings: [
    { name: "own_inventory", key: { broker_id: 1, status: 1, area: 1, beds: 1, rent: 1 } },
    { name: "network_inventory", key: { share: 1, status: 1, area: 1, beds: 1, rent: 1 } },
    { name: "listing_location", key: { location: "2dsphere" } },
  ],
  areas: [{ name: "area_name", key: { name: 1 }, unique: true }],
  places: [
    { name: "area_place_type", key: { area: 1, type: 1 } },
    { name: "place_location", key: { location: "2dsphere" } },
  ],
  contacts: [
    { name: "tenant_wa_identity", key: { broker_id: 1, "identities.wa_id": 1 }, unique: true,
      partialFilterExpression: { "identities.wa_id": { $type: "string" } } },
    { name: "tenant_web_identity", key: { broker_id: 1, "identities.web_vids": 1 } },
  ],
  requests: [
    { name: "tenant_contact_status", key: { broker_id: 1, contact_id: 1, status: 1 } },
    { name: "tenant_persona_area", key: { broker_id: 1, persona: 1, status: 1, "filters.area": 1 } },
  ],
  sessions: [{ name: "tenant_contact_started", key: { broker_id: 1, contact_id: 1, started_at: -1 } }],
  messages: [
    { name: "tenant_channel_message", key: { broker_id: 1, channel: 1, receiver_scope: 1, channel_msg_id: 1 }, unique: true,
      partialFilterExpression: { channel_msg_id: { $type: "string" } } },
    { name: "tenant_session_history", key: { broker_id: 1, session_id: 1, at: -1, _id: -1 } },
    { name: "message_expiry", key: { delete_after: 1 }, expireAfterSeconds: 0 },
  ],
  share_requests: [
    { name: "share_revision", key: { renter_broker_id: 1, request_id: 1, request_revision: 1, listing_id: 1 }, unique: true },
    { name: "outgoing_shares", key: { renter_broker_id: 1, status: 1, expires_at: 1 } },
    { name: "incoming_shares", key: { listing_broker_id: 1, status: 1, expires_at: 1 } },
  ],
  viewings: [
    { name: "viewing_idempotency", key: { broker_id: 1, request_id: 1, idempotency_key: 1 }, unique: true },
    { name: "tenant_viewing_time", key: { broker_id: 1, status: 1, slot_at: 1 } },
    // Only canonical 30-minute UTC grid starts may be written as confirmed.
    { name: "confirmed_listing_slot", key: { listing_id: 1, slot_at: 1 }, unique: true,
      partialFilterExpression: { status: "confirmed" } },
  ],
  notifications: [
    { name: "tenant_event_once", key: { broker_id: 1, event_key: 1 }, unique: true },
    { name: "tenant_unread_recent", key: { broker_id: 1, read_at: 1, created_at: -1, _id: -1 } },
  ],
  audit_log: [
    { name: "tenant_audit_request", key: { broker_id: 1, "refs.request": 1, at: -1 } },
    { name: "tenant_audit_session", key: { broker_id: 1, "refs.session": 1, at: -1 } },
  ],
  seed_deployments: [
    { name: "seed_version_env", key: { dataset: 1, version: 1, environment: 1 }, unique: true },
  ],
  otp_challenges: [
    { name: "tenant_otp_challenge", key: { broker_id: 1, challenge_id: 1 }, unique: true },
    { name: "otp_expiry", key: { expiry: 1 }, expireAfterSeconds: 0 },
  ],
  listing_drafts: [
    { name: "tenant_draft_status", key: { broker_id: 1, status: 1, updated_at: -1, _id: -1 } },
  ],
  conversation_events: [
    { name: "tenant_conversation_event", key: { broker_id: 1, channel: 1, receiver_scope: 1, event_key: 1 }, unique: true },
    { name: "conversation_work_claim", key: { state: 1, claim_after: 1 } },
    { name: "contact_generation_work", key: { broker_id: 1, contact_id: 1, generation: 1, state: 1 } },
  ],
  action_claims: [
    { name: "tenant_action_ref", key: { broker_id: 1, action_ref: 1 }, unique: true },
    { name: "contact_generation_actions", key: { broker_id: 1, contact_id: 1, generation: 1 } },
    { name: "action_expiry", key: { expires_at: 1 }, expireAfterSeconds: 0 },
  ],
} as const satisfies Record<string, readonly Index[]>;
