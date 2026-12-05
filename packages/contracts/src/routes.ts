import { z } from "zod";
import { ChatResponse, Inbound } from "./chat";
import { Ack, ApiError, CursorQuery, Instant, Reference, Revision, RevisionBody } from "./common";
import * as dto from "./dtos";

type Route = {
  method: "GET" | "POST" | "PATCH";
  path: `/${string}`;
  owner: "B01" | "B02" | "B03" | "B04" | "B05" | "B06" | "B07" | "B08";
  access: "public" | "guest" | "broker" | "preauth" | "provider";
  csrf: boolean;
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
  response: z.ZodType;
  wire?: "raw" | "photo" | "multipart" | "text";
  status?: 201 | 202;
};

const guest = { access: "guest", csrf: false } as const;
const guestMutation = { access: "guest", csrf: true } as const;
const broker = { access: "broker", csrf: false } as const;
const brokerMutation = { access: "broker", csrf: true } as const;
const provider = { access: "provider", csrf: false, owner: "B07" } as const;
const id = z.strictObject({ id: Reference });
const detail = z.strictObject({ detail_ref: Reference });
const photo = z.strictObject({ detail_ref: Reference, photo_ref: Reference });
const draftPhoto = z.strictObject({ id: Reference, photo_ref: Reference });
const bytes = z.instanceof(Uint8Array);
const probe = (status: "ok" | "ready" | "unavailable") => z.strictObject({ status: z.literal(status) });

export const routes = {
  health: { method: "GET", path: "/health", owner: "B01", access: "public", csrf: false, response: probe("ok") },
  ready: { method: "GET", path: "/ready", owner: "B01", access: "public", csrf: false,
    response: z.union([probe("ready"), probe("unavailable")]) },
  guestSession: { method: "POST", path: "/api/auth/guest/session", owner: "B01", access: "public", csrf: false,
    body: z.strictObject({}), response: dto.CsrfToken },
  consoleCsrf: { method: "GET", path: "/api/auth/console/csrf", owner: "B01", access: "preauth", csrf: false,
    response: dto.CsrfToken },
  consoleLogin: { method: "POST", path: "/api/auth/console/login", owner: "B01", access: "preauth", csrf: true,
    body: dto.Login, response: dto.CsrfToken },
  consoleLogout: { method: "POST", path: "/api/auth/console/logout", owner: "B01", ...brokerMutation,
    body: z.strictObject({}), response: Ack },
  chatMessage: { method: "POST", path: "/api/chat/message", owner: "B04", ...guestMutation, body: Inbound, status: 202,
    response: z.strictObject({ accepted: z.literal(true), revision: Revision }) },
  chatUpdates: { method: "GET", path: "/api/chat/updates", owner: "B04", ...guest, query: CursorQuery,
    response: dto.page(ChatResponse).extend({ revision: Revision }) },
  renterState: { method: "GET", path: "/api/renter/state", owner: "B02", ...guest, response: dto.RenterState },
  renterFilters: { method: "POST", path: "/api/renter/filters", owner: "B02", ...guestMutation,
    body: dto.FilterPatch, response: dto.RenterState },
  renterDetail: { method: "GET", path: "/api/renter/properties/[detail_ref]", owner: "B02", ...guest,
    params: detail, response: dto.PropertyDetail },
  renterPhoto: { method: "GET", path: "/api/renter/properties/[detail_ref]/photos/[photo_ref]", owner: "B02", ...guest,
    params: photo, response: bytes, wire: "photo" },
  renterViewings: { method: "GET", path: "/api/renter/viewings", owner: "B05", ...guest, query: CursorQuery,
    response: dto.page(dto.Viewing) },
  renterViewingCreate: { method: "POST", path: "/api/renter/viewings", owner: "B05", ...guestMutation,
    body: dto.ViewingCreate, response: dto.Viewing, status: 201 },
  otpChallenge: { method: "POST", path: "/api/renter/otp/challenge", owner: "B05", ...guestMutation, body: dto.OtpChallenge,
    response: z.strictObject({ challenge_ref: Reference, expires_at: Instant }) },
  otpVerify: { method: "POST", path: "/api/renter/otp/verify", owner: "B05", ...guestMutation, body: dto.OtpVerify,
    response: Ack },
  inventory: { method: "GET", path: "/api/console/inventory", owner: "B06", ...broker, query: CursorQuery,
    response: dto.page(dto.InventoryItem) },
  inventoryCreate: { method: "POST", path: "/api/console/inventory", owner: "B06", ...brokerMutation,
    body: dto.DraftCreate, response: dto.Draft, status: 201 },
  inventoryUpdate: { method: "PATCH", path: "/api/console/inventory", owner: "B06", ...brokerMutation,
    body: RevisionBody.extend({ listing_ref: Reference, status: z.enum(["available", "unavailable"]) }),
    response: dto.InventoryItem },
  inventoryPhoto: { method: "GET", path: "/api/console/inventory/[detail_ref]/photos/[photo_ref]", owner: "B06",
    ...broker, params: photo, wire: "photo", response: bytes },
  network: { method: "GET", path: "/api/console/network", owner: "B03", ...broker, query: CursorQuery,
    response: dto.page(dto.NetworkCandidate) },
  shares: { method: "GET", path: "/api/console/shares", owner: "B03", ...broker,
    query: CursorQuery.extend({ direction: z.enum(["incoming", "outgoing"]).optional() }), response: dto.page(dto.Share) },
  shareApprove: { method: "POST", path: "/api/shares/[id]/approve", owner: "B03", ...brokerMutation,
    params: id, body: RevisionBody, response: dto.Share },
  shareDecline: { method: "POST", path: "/api/shares/[id]/decline", owner: "B03", ...brokerMutation,
    params: id, body: RevisionBody, response: dto.Share },
  leads: { method: "GET", path: "/api/console/leads", owner: "B05", ...broker, query: CursorQuery, response: dto.page(dto.Lead) },
  consoleViewings: { method: "GET", path: "/api/console/viewings", owner: "B05", ...broker, query: CursorQuery,
    response: dto.page(dto.Viewing) },
  consoleViewingAction: { method: "POST", path: "/api/console/viewings/[id]/action", owner: "B05", ...brokerMutation,
    params: id, body: dto.ViewingAction, response: dto.Viewing },
  drafts: { method: "GET", path: "/api/console/listing-drafts", owner: "B06", ...broker, query: CursorQuery,
    response: dto.page(dto.Draft) },
  draftCreate: { method: "POST", path: "/api/console/listing-drafts", owner: "B06", ...brokerMutation,
    body: dto.DraftCreate, response: dto.Draft, status: 201 },
  draftGet: { method: "GET", path: "/api/console/listing-drafts/[id]", owner: "B06", ...broker, params: id, response: dto.Draft },
  draftPatch: { method: "PATCH", path: "/api/console/listing-drafts/[id]", owner: "B06", ...brokerMutation,
    params: id, body: RevisionBody.extend({ patch: dto.DraftPatch }), response: dto.Draft },
  draftAction: { method: "POST", path: "/api/console/listing-drafts/[id]/action", owner: "B06", ...brokerMutation,
    params: id, body: dto.DraftAction, response: dto.Draft },
  draftUpload: { method: "POST", path: "/api/console/listing-drafts/[id]/photos", owner: "B06", ...brokerMutation,
    params: id, wire: "multipart", body: RevisionBody.extend({ file: bytes.refine((value) => value.length > 0 && value.length <= 8 * 1024 * 1024) }),
    response: dto.Draft, status: 201 },
  draftPhoto: { method: "GET", path: "/api/console/listing-drafts/[id]/photos/[photo_ref]", owner: "B06", ...broker,
    params: draftPhoto, wire: "photo", response: bytes },
  dashboard: { method: "GET", path: "/api/console/dashboard", owner: "B08", ...broker, response: dto.Dashboard },
  notifications: { method: "GET", path: "/api/notifications", owner: "B08", ...broker, query: CursorQuery,
    response: dto.page(dto.Notification) },
  unreadCount: { method: "GET", path: "/api/notifications/unread-count", owner: "B08", ...broker, response: dto.UnreadCount },
  notificationRead: { method: "PATCH", path: "/api/notifications/[id]/read", owner: "B08", ...brokerMutation,
    params: id, body: z.strictObject({}), response: Ack },
  notificationsReadAll: { method: "PATCH", path: "/api/notifications/read-all", owner: "B08", ...brokerMutation,
    body: z.strictObject({}), response: Ack },
  waChallenge: { method: "GET", path: "/webhook/wa", ...provider, wire: "text",
    query: z.strictObject({ "hub.mode": z.literal("subscribe"), "hub.verify_token": z.string().min(1).max(256),
      "hub.challenge": z.string().regex(/^[0-9]{1,128}$/) }),
    response: z.string().regex(/^[0-9]{1,128}$/) },
  waReceive: { method: "POST", path: "/webhook/wa", ...provider, wire: "raw",
    body: bytes.refine((value) => value.length > 0 && value.length <= 256 * 1024),
    response: Ack },
} as const satisfies Record<string, Route>;

export type RouteName = keyof typeof routes;
export { ApiError };
