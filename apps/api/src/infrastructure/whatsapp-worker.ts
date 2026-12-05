import type { WhatsAppInboxPort, WhatsAppOutboxPort, WhatsAppOutboxRecord, WhatsAppProcessor } from "../channels/whatsapp";

export type WhatsAppSender = Readonly<{
  send(recipient: string, payload: WhatsAppOutboxRecord["payload"]): Promise<string>;
}>;

export async function dispatchOutboxOnce(outbox: WhatsAppOutboxPort, sender: WhatsAppSender, record: WhatsAppOutboxRecord): Promise<"sent" | "skipped"> {
  if (!(await outbox.markSending(record.idempotencyKey))) return "skipped";
  try {
    const providerMessageId = await sender.send(record.recipient, record.payload);
    await outbox.markSent(record.idempotencyKey, providerMessageId);
    return "sent";
  } catch {
    await outbox.markFailed(record.idempotencyKey, "provider_error");
    return "skipped";
  }
}

export async function processInboxOnce(inbox: WhatsAppInboxPort, processor: WhatsAppProcessor, now = new Date(), lockMs = 30_000, maxAttempts = 5): Promise<boolean> {
  const record = await inbox.claimDue(now, new Date(now.getTime() + lockMs), maxAttempts);
  if (!record) return false;
  try {
    await processor(record.message);
    await inbox.markStatus(record.providerMessageId, "done");
  } catch {
    await inbox.markStatus(record.providerMessageId, "failed");
  }
  return true;
}
