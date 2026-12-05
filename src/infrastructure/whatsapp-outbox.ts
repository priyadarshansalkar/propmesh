import "server-only";
import type { Collection } from "mongodb";
import { getDatabase } from "./mongo";
import type { WhatsAppOutboxPort, WhatsAppOutboxRecord } from "../channels/whatsapp";

type StoredOutbox = WhatsAppOutboxRecord & { _id: string; expireAt: Date };

export class MongoWhatsAppOutbox implements WhatsAppOutboxPort {
  private collection?: Promise<Collection<StoredOutbox>>;

  private readyCollection() {
    this.collection ??= this.initialize().catch((error: unknown) => {
      this.collection = undefined;
      throw error;
    });
    return this.collection;
  }

  private async initialize() {
    const collection = (await getDatabase()).collection<StoredOutbox>("whatsapp_outbox");
    await collection.createIndex({ idempotencyKey: 1 }, { unique: true });
    await collection.createIndex({ status: 1, createdAt: 1 });
    await collection.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 });
    return collection;
  }

  async enqueueOnce(record: WhatsAppOutboxRecord): Promise<"created" | "duplicate"> {
    const collection = await this.readyCollection();
    try {
      await collection.insertOne({ ...record, _id: record.idempotencyKey, expireAt: new Date(record.createdAt.getTime() + 30 * 24 * 60 * 60 * 1000) });
      return "created";
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) return "duplicate";
      throw error;
    }
  }

  async markSending(idempotencyKey: string) { const result = await (await this.readyCollection()).findOneAndUpdate({ _id: idempotencyKey, status: "pending" }, { $set: { status: "sending" }, $inc: { attempts: 1 } }, { returnDocument: "after" }); return result !== null; }
  async markSent(idempotencyKey: string, providerMessageId: string) { await (await this.readyCollection()).updateOne({ _id: idempotencyKey, status: "sending" }, { $set: { status: "sent", providerMessageId, sentAt: new Date() } }); }
  async markDeferred(idempotencyKey: string) { await (await this.readyCollection()).updateOne({ _id: idempotencyKey, status: { $in: ["pending", "sending"] } }, { $set: { status: "deferred_window_closed" } }); }
  async markFailed(idempotencyKey: string, errorCode: string) { await (await this.readyCollection()).updateOne({ _id: idempotencyKey, status: { $in: ["pending", "sending"] } }, { $set: { status: "failed", lastError: errorCode } }); }
  async listPending(limit = 20) { return (await this.readyCollection()).find({ status: "pending" }).sort({ createdAt: 1 }).limit(limit).toArray(); }
}
