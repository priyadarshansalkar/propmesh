// Server-side interfaces only. Implementations, credentials and storage models stay in the API.
import type { z } from "zod";
import type { ChatResponse, WhatsAppResponse } from "./chat";
import type { Draft, Lead, Notification, Share, Viewing } from "./dtos";
import type { LeadMilestone } from "./lead";
import type { draftStates, shareStates, viewingStates } from "./transitions";

export interface Clock {
  now(): Date;
}

export type BrokerScope = Readonly<{ brokerId: string; principalId: string }>;
export type GuestScope = Readonly<{ brokerId: string; sessionId: string; contactId: string }>;
export type Cas<T> = { kind: "updated"; value: T } | { kind: "conflict" | "not_found" };

export interface IdentityPort {
  resolveConsole(cookie: string): Promise<BrokerScope | null>;
  resolveGuest(cookie: string): Promise<GuestScope | null>;
  resolveReceivingSender(senderId: string): Promise<{ brokerId: string } | null>;
}

export interface ConsentPort {
  read(scope: GuestScope): Promise<{ optedOut: boolean; whatsappOptIn: boolean; verified: boolean } | null>;
}

export interface CatalogPort {
  ownListingIds(scope: BrokerScope, candidates: readonly number[]): Promise<readonly number[]>;
  authorizedListingId(scope: GuestScope, detailRef: string, at: Date): Promise<number | null>;
}

export interface SharePort {
  // Atomically guard the authoritative request revision, then write vote and resulting status.
  recordVoteAtomically(scope: BrokerScope, shareRef: string, expectedShareRevision: number,
    vote: "approve" | "decline", at: Date): Promise<Cas<z.output<typeof Share>>>;
  hasCurrentGrant(scope: GuestScope, requestRef: string, listingId: number,
    requestRevision: number, at: Date): Promise<boolean>;
}

export interface ViewingPort {
  // A single conditional update reserves the slot through the confirmed-only unique index.
  confirmAtomically(scope: BrokerScope, viewingRef: string, revision: number, idempotencyKey: string,
    at: Date): Promise<Cas<z.output<typeof Viewing>> | { kind: "slot_conflict" }>;
  transition(scope: BrokerScope, viewingRef: string, revision: number, idempotencyKey: string,
    next: Exclude<(typeof viewingStates)[number], "confirmed">): Promise<Cas<z.output<typeof Viewing>>>;
}

export interface DraftPort {
  transition(scope: BrokerScope, draftRef: string, revision: number,
    next: (typeof draftStates)[number]): Promise<Cas<z.output<typeof Draft>>>;
}

export interface LeadPort {
  // Atomically records one server-derived milestone and the first hot-crossing effect, if any.
  awardOnce(scope: GuestScope, requestRef: string, milestone: LeadMilestone): Promise<
    { kind: "awarded" | "duplicate"; lead: z.output<typeof Lead> } | { kind: "not_found" }
  >;
}

export interface NotificationPort {
  markRead(scope: BrokerScope, notificationRef: string, at: Date): Promise<boolean>;
  appendOnce(scope: BrokerScope, dedupeKey: string, notification: z.input<typeof Notification>): Promise<void>;
}

export interface ActionPort {
  consume(scope: GuestScope, requestRef: string, actionRef: string, revision: number,
    generation: number, purpose: string, at: Date): Promise<
      { kind: "accepted" | "in_progress" | "stale" | "unknown" } |
      { kind: "replay"; resultRef: string }
    >;
}

export type ConversationEvent = Readonly<{
  eventKey: string;
  payloadDigest: string;
  acceptedAt: Date;
  channel: "web" | "whatsapp";
  receiverScope: string;
  revision: number;
  generation: number;
  input: { kind: "text"; text: string } | { kind: "action"; actionRef: string } | { kind: "opt_out" };
}>;

export type ConversationFence = Readonly<{ generation: number; revision: number; leaseToken: string }>;
type ResponseForChannel =
  | { channel: "web"; payload: z.output<typeof ChatResponse> }
  | { channel: "whatsapp"; payload: z.output<typeof WhatsAppResponse> };

export interface ConversationPort {
  // Persist consent and advance the contact fence before acknowledging STOP. Duplicate keys are no-ops.
  stopAndInvalidate(scope: GuestScope, eventIdentity: Pick<ConversationEvent, "eventKey" | "channel" | "receiverScope" | "payloadDigest" | "acceptedAt">):
    Promise<"applied" | "duplicate" | "conflict">;
  acceptOnce(scope: GuestScope, event: Omit<ConversationEvent, "input"> & {
    input: Exclude<ConversationEvent["input"], { kind: "opt_out" }>;
  }): Promise<"accepted" | "duplicate" | "conflict">;
  claimDue(at: Date, leaseUntil: Date): Promise<{
    scope: GuestScope; event: ConversationEvent; leaseToken: string;
  } | null>;
  publishIfCurrent(scope: GuestScope, eventKey: string, fence: ConversationFence,
    response: ResponseForChannel): Promise<boolean>;
  authorizeDispatchIfCurrent(scope: GuestScope, effectKey: string, fence: ConversationFence,
    at: Date): Promise<boolean>;
}

export interface PrivateMediaPort {
  openAuthorized(scope: BrokerScope | GuestScope, parentRef: string, photoRef: string,
    at: Date): Promise<ReadableStream<Uint8Array> | null>;
}

export interface OtpPort {
  issue(scope: GuestScope, phone: string): Promise<{ challengeRef: string; expiresAt: Date } | null>;
  consume(scope: GuestScope, challengeRef: string, code: string, at: Date): Promise<boolean>;
}

export interface AuditPort {
  append(scope: BrokerScope | GuestScope, event: Readonly<{
    action: string; correlationId: string; at: Date;
    requestRef?: string; shareStatus?: (typeof shareStates)[number];
  }>): Promise<void>;
}
