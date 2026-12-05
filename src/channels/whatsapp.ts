import { createHmac, timingSafeEqual } from "node:crypto";
import { WhatsAppMessage, WhatsAppPayload } from "@propmesh/contracts/whatsapp";
import { z } from "zod";

export type InboundWhatsAppMessage = Readonly<{
  providerMessageId: string;
  sender: string;
  timestamp: Date;
  input: { kind: "text"; text: string } | { kind: "action"; actionId: string; title: string } | { kind: "unsupported" };
}>;

export type WhatsAppInboxRecord = Readonly<{
  providerMessageId: string;
  receiverId: string;
  message: InboundWhatsAppMessage;
  receivedAt: Date;
  status: "received" | "processing" | "done" | "failed";
  attempts: number;
  lockedUntil: Date | null;
  lastError: string | null;
  processedAt?: Date;
}>;

export interface WhatsAppInboxPort {
  acceptOnce(record: WhatsAppInboxRecord): Promise<"accepted" | "duplicate">;
  markStatus(providerMessageId: string, status: WhatsAppInboxRecord["status"]): Promise<void>;
  claimDue(now: Date, lockUntil: Date, maxAttempts: number): Promise<WhatsAppInboxRecord | null>;
  recoverDue(now: Date, maxAttempts: number): Promise<readonly WhatsAppInboxRecord[]>;
}

export type WhatsAppOutboundPayload = Readonly<{ kind: "text"; text: string } | { kind: "reply_buttons"; text: string; buttons: readonly { id: string; title: string }[] }>;
export type WhatsAppOutboxRecord = Readonly<{ idempotencyKey: string; recipient: string; payload: WhatsAppOutboundPayload; status: "pending" | "sending" | "sent" | "deferred_window_closed" | "failed"; attempts: number; providerMessageId?: string; lastError: string | null; createdAt: Date; sentAt?: Date }>;

export interface WhatsAppOutboxPort {
  enqueueOnce(record: WhatsAppOutboxRecord): Promise<"created" | "duplicate">;
  markSending(idempotencyKey: string): Promise<boolean>;
  markSent(idempotencyKey: string, providerMessageId: string): Promise<void>;
  markDeferred(idempotencyKey: string): Promise<void>;
  markFailed(idempotencyKey: string, errorCode: string): Promise<void>;
  listPending?(limit?: number): Promise<readonly WhatsAppOutboxRecord[]>;
}

export type WhatsAppProcessor = (message: InboundWhatsAppMessage) => Promise<void>;

const entrySchema = z.object({
  changes: z.array(z.strictObject({ value: z.unknown() })).max(50),
});
const valueSchema = z.object({
  metadata: z.strictObject({ phone_number_id: z.string().min(1).max(256) }).optional(),
  messages: z.array(WhatsAppMessage).max(50).optional(),
});

export function constantTimeEqual(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function constantTimeBytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  return left.byteLength === right.byteLength && timingSafeEqual(Buffer.from(left), Buffer.from(right));
}

export function verifySignature(rawBody: Uint8Array, header: string | null, secret: string): boolean {
  if (!header || !/^sha256=[0-9a-f]{64}$/i.test(header)) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  return constantTimeEqual(expected, header.toLowerCase());
}

export function normalizePayload(raw: unknown): { receiverId: string; messages: InboundWhatsAppMessage[] } | null {
  const payload = WhatsAppPayload.safeParse(raw);
  if (!payload.success || payload.data.object !== "whatsapp_business_account") return null;
  const messages: InboundWhatsAppMessage[] = [];
  let receiverId = "unknown";
  for (const rawEntry of payload.data.entry) {
    const entry = entrySchema.safeParse(rawEntry);
    if (!entry.success) continue;
    for (const change of entry.data.changes) {
      const value = valueSchema.safeParse(change.value);
      if (!value.success) continue;
      receiverId = value.data.metadata?.phone_number_id ?? receiverId;
      for (const message of value.data.messages ?? []) messages.push({ providerMessageId: message.id, sender: message.from, timestamp: new Date(Number(message.timestamp) * 1000), input: message.text ? { kind: "text", text: message.text.body } : message.interactive?.button_reply ? { kind: "action", actionId: message.interactive.button_reply.id, title: message.interactive.button_reply.title } : message.interactive?.list_reply ? { kind: "action", actionId: message.interactive.list_reply.id, title: message.interactive.list_reply.title } : { kind: "unsupported" } });
    }
  }
  return { receiverId, messages };
}
