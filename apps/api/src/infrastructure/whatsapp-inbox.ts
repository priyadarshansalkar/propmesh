import "server-only";
import type { Collection } from "mongodb";
import { getDatabase } from "./mongo";
import type { WhatsAppInboxPort, WhatsAppInboxRecord } from "../channels/whatsapp";

type StoredRecord = WhatsAppInboxRecord & { _id: string; expireAt: Date };

export class MongoWhatsAppInbox implements WhatsAppInboxPort {
  private readonly collection: Promise<Collection<StoredRecord>>;
  private readonly indexes: Promise<void>;

  constructor() {
    this.collection = getDatabase().then((db) => db.collection<StoredRecord>("whatsapp_inbox"));
    this.indexes = this.ensureIndexes();
  }

  async ensureIndexes() {
    const collection = await this.collection;
    await collection.createIndex({ providerMessageId: 1 }, { unique: true });
    await collection.createIndex({ expireAt: 1 }, { expireAfterSeconds: 0 });
  }

  async acceptOnce(record: WhatsAppInboxRecord): Promise<"accepted" | "duplicate"> {
    await this.indexes;
    const collection = await this.collection;
    try {
      await collection.insertOne({ ...record, _id: record.providerMessageId, expireAt: new Date(record.receivedAt.getTime() + 7 * 24 * 60 * 60 * 1000) });
      return "accepted";
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) return "duplicate";
      throw error;
    }
  }

  async markStatus(providerMessageId: string, status: WhatsAppInboxRecord["status"]): Promise<void> {
    await this.indexes;
    const collection = await this.collection;
    await collection.updateOne({ _id: providerMessageId }, { $set: { status } });
  }
}
