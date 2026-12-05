import "server-only";
import type { Collection } from "mongodb";
import { getDatabase } from "./mongo";
import type { WhatsAppInboxPort, WhatsAppInboxRecord } from "../channels/whatsapp";

type StoredRecord = WhatsAppInboxRecord & { _id: string; expireAt: Date };

export class MongoWhatsAppInbox implements WhatsAppInboxPort {
  private collection?: Promise<Collection<StoredRecord>>;

  private readyCollection() {
    this.collection ??= this.initialize().catch((error: unknown) => {
      this.collection = undefined;
      throw error;
    });
    return this.collection;
  }

  private async initialize() {
    const collection = (await getDatabase()).collection<StoredRecord>("whatsapp_inbox");
    await collection.createIndex({ providerMessageId: 1 }, { unique: true });
    await collection.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 });
    return collection;
  }

  async acceptOnce(record: WhatsAppInboxRecord): Promise<"accepted" | "duplicate"> {
    const collection = await this.readyCollection();
    try {
      await collection.insertOne({ ...record, _id: record.providerMessageId, expireAt: new Date(record.receivedAt.getTime() + 7 * 24 * 60 * 60 * 1000) });
      return "accepted";
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) return "duplicate";
      throw error;
    }
  }

  async markStatus(providerMessageId: string, status: WhatsAppInboxRecord["status"]): Promise<void> {
    const collection = await this.readyCollection();
    await collection.updateOne({ _id: providerMessageId }, { $set: { status, ...(status === "done" ? { processedAt: new Date() } : {}) } });
  }

  async claimDue(now: Date, lockUntil: Date, maxAttempts: number): Promise<WhatsAppInboxRecord | null> {
    const collection = await this.readyCollection();
    const result = await collection.findOneAndUpdate({ status: { $in: ["received", "processing"] }, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }], attempts: { $lt: maxAttempts } }, { $set: { status: "processing", lockedUntil: lockUntil }, $inc: { attempts: 1 } }, { sort: { receivedAt: 1 }, returnDocument: "after" });
    return result ?? null;
  }

  async recoverDue(now: Date, maxAttempts: number): Promise<readonly WhatsAppInboxRecord[]> {
    const collection = await this.readyCollection();
    await collection.updateMany({ status: "processing", lockedUntil: { $lte: now }, attempts: { $gte: maxAttempts } }, { $set: { status: "failed", lastError: "retry_limit" } });
    return collection.find({ status: { $in: ["received", "processing"] }, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }], attempts: { $lt: maxAttempts } }).sort({ receivedAt: 1 }).limit(50).toArray();
  }
}
