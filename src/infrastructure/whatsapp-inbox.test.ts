import { expect, it, vi } from "vitest";
import { MongoWhatsAppInbox } from "./whatsapp-inbox";

vi.mock("server-only", () => ({}));
const getDatabase = vi.hoisted(() => vi.fn());
vi.mock("./mongo", () => ({ getDatabase }));

it("starts lazily and retries after a failed MongoDB connection", async () => {
  const updateOne = vi.fn().mockResolvedValue({});
  const createIndex = vi.fn().mockResolvedValue("index");
  getDatabase.mockRejectedValueOnce(new Error("simulated timeout"))
    .mockResolvedValueOnce({ collection: () => ({ createIndex, updateOne }) });

  const inbox = new MongoWhatsAppInbox();
  expect(getDatabase).not.toHaveBeenCalled();
  await expect(inbox.markStatus("synthetic-id", "failed")).rejects.toThrow("simulated timeout");
  await inbox.markStatus("synthetic-id", "failed");

  expect(getDatabase).toHaveBeenCalledTimes(2);
  expect(createIndex).toHaveBeenCalledTimes(2);
  expect(updateOne).toHaveBeenCalledWith({ _id: "synthetic-id" }, { $set: { status: "failed" } });
});
