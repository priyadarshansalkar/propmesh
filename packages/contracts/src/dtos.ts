import { z } from "zod";
import { AuthorizedCard, Filters, PendingCard } from "./chat";
import { Instant, Reference, Revision, ViewingSlotStart } from "./common";
import { LeadMilestone, projectLead } from "./lead";
import { draftStates, shareStates, viewingStates } from "./transitions";

export function page<T extends z.ZodType>(item: T) {
  return z.strictObject({ items: z.array(item).max(50), next_cursor: Reference.nullable() });
}

export const CsrfToken = z.strictObject({ csrf_token: Reference });
export const Login = z.strictObject({ login_ticket: z.string().min(1).max(4096) });
export const RenterState = z.strictObject({
  filters: Filters,
  cards: z.array(z.discriminatedUnion("kind", [AuthorizedCard, PendingCard])).max(50),
  revision: Revision,
});
export const FilterPatch = z.strictObject({
  revision: Revision,
  patch: Filters.partial().refine((value) => Object.keys(value).length > 0),
});
export const PropertyDetail = z.strictObject({
  card: AuthorizedCard, description: z.string().max(2000).nullable(),
  address: z.string().max(300).nullable(), revision: Revision,
});
export const NetworkCandidate = z.strictObject({
  area: z.string().min(1).max(80), beds: z.int().nonnegative(), rent: z.int().positive(),
  relaxed_label: z.string().max(160).nullable(),
});
export const Share = z.strictObject({
  share_ref: Reference, status: z.enum(shareStates), revision: Revision, request_revision: Revision, expires_at: Instant,
  direction: z.enum(["incoming", "outgoing"]),
  own_approval: z.boolean(), counterparty_approval: z.boolean(),
});
export const Viewing = z.strictObject({
  viewing_ref: Reference, status: z.enum(viewingStates), revision: Revision,
  proposed_at: ViewingSlotStart.nullable(),
});
export const ViewingCreate = z.strictObject({
  detail_ref: Reference, preferred_at: ViewingSlotStart, interest: z.literal(true),
  consent: z.literal(true), idempotency_key: Reference, revision: Revision,
});
export const ViewingAction = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("propose"), proposed_at: ViewingSlotStart, revision: Revision }),
  z.strictObject({ action: z.enum(["confirm", "complete", "cancel"]), revision: Revision }),
]);
export const OtpChallenge = z.strictObject({ phone: z.string().regex(/^\+[1-9][0-9]{7,14}$/) });
export const OtpVerify = z.strictObject({ challenge_ref: Reference, code: z.string().regex(/^[0-9]{4,8}$/) });
export const Lead = z.strictObject({
  request_ref: Reference, value: z.int().min(0).max(100), band: z.enum(["cold", "warm", "hot"]),
  reasons: z.array(LeadMilestone).max(9),
}).refine(({ reasons, value, band }) => {
  const projected = projectLead(reasons);
  return projected.reasons.length === reasons.length && value === projected.value && band === projected.band;
}, "Lead score, band and unique milestones must agree");
export const DraftFields = z.strictObject({
  property_type: z.enum(["apartment", "landed"]).nullable(),
  subtype: z.string().max(80).nullable(),
  area: z.string().max(80).nullable(),
  exact_location: z.string().max(300).nullable(),
  rent: z.int().positive().max(100000).nullable(),
  beds: z.int().min(0).max(20).nullable(),
  baths: z.int().min(0).max(20).nullable(),
  furnished: z.string().max(80).nullable(),
  floor_area_sqft: z.int().positive().max(100000).nullable(),
  facing: z.string().max(80).nullable(),
  available_from: z.iso.date().nullable(),
  facilities: z.array(z.string().max(80)).max(20),
});
export const DraftCreate = DraftFields.partial().extend({ listing_ref: Reference.optional() });
export const DraftPatch = DraftFields.partial().refine((value) => Object.keys(value).length > 0);
export const Draft = z.strictObject({
  draft_ref: Reference, revision: Revision, status: z.enum(draftStates), fields: DraftFields,
  photo_refs: z.array(Reference).max(10), issues: z.array(z.string().max(160)).max(30),
});
export const DraftAction = z.strictObject({
  action: z.enum(["validate", "submit", "request_changes", "approve", "publish"]), revision: Revision,
});
export const InventoryItem = z.strictObject({
  card: AuthorizedCard, revision: Revision, status: z.enum(["available", "unavailable"]),
});
export const Notification = z.strictObject({
  notification_ref: Reference,
  type: z.enum(["lead_hot", "viewing_created", "viewing_updated", "viewing_cancelled",
    "share_requested", "share_decided", "listing_submitted"]),
  target_ref: Reference, created_at: Instant, read_at: Instant.nullable(),
});
export const UnreadCount = z.strictObject({ unread_count: z.int().nonnegative() });
export const Dashboard = z.strictObject({ unread_count: z.int().nonnegative(), leads: z.int().nonnegative(),
  viewings: z.int().nonnegative(), incoming_shares: z.int().nonnegative() });
