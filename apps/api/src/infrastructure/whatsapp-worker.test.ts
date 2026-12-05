import { describe, expect, it, vi } from "vitest";
import { dispatchOutboxOnce, processInboxOnce } from "./whatsapp-worker";
import type { WhatsAppInboxPort, WhatsAppOutboxPort, WhatsAppOutboxRecord } from "../channels/whatsapp";

const record: WhatsAppOutboxRecord = { idempotencyKey: "wa:1:assistant", recipient: "synthetic", payload: { kind: "text", text: "hello" }, status: "pending", attempts: 0, lastError: null, createdAt: new Date("2026-12-05T00:00:00Z") };
const outbox = (sending = true): WhatsAppOutboxPort => ({ enqueueOnce: vi.fn(), markSending: vi.fn(async () => sending), markSent: vi.fn(), markDeferred: vi.fn(), markFailed: vi.fn() });

describe("WhatsApp workers", () => {
  it("sends an outbox item once and marks provider success", async () => {
    const store = outbox();
    const sender = { send: vi.fn(async () => "provider-1") };
    expect(await dispatchOutboxOnce(store, sender, record)).toBe("sent");
    expect(sender.send).toHaveBeenCalledWith("synthetic", record.payload);
    expect(store.markSent).toHaveBeenCalledWith(record.idempotencyKey, "provider-1");
  });

  it("marks provider failures without throwing", async () => {
    const store = outbox();
    const sender = { send: vi.fn(async () => { throw new Error("network"); }) };
    await expect(dispatchOutboxOnce(store, sender, record)).resolves.toBe("skipped");
    expect(store.markFailed).toHaveBeenCalledWith(record.idempotencyKey, "provider_error");
  });

  it("claims, processes, and completes inbox work", async () => {
    const message = { providerMessageId: "wamid-1", sender: "synthetic", timestamp: new Date(), input: { kind: "text" as const, text: "hello" } };
    const inbox: WhatsAppInboxPort = { acceptOnce: vi.fn(), markStatus: vi.fn(), claimDue: vi.fn(async () => ({ providerMessageId: "wamid-1", receiverId: "phone", message, receivedAt: new Date(), status: "processing" as const, attempts: 1, lockedUntil: null, lastError: null })), recoverDue: vi.fn() };
    const processor = vi.fn(async () => undefined);
    expect(await processInboxOnce(inbox, processor, new Date("2026-12-05T00:00:00Z"))).toBe(true);
    expect(processor).toHaveBeenCalledWith(message);
    expect(inbox.markStatus).toHaveBeenCalledWith("wamid-1", "done");
  });
});
