import { expect, it, vi } from "vitest";
import { MongoWhatsAppOutbox } from "./whatsapp-outbox";

vi.mock("server-only", () => ({}));
const getDatabase = vi.hoisted(() => vi.fn());
vi.mock("./mongo", () => ({ getDatabase }));

it("defers connection until an operation and retries initialization after a timeout", async () => {
  const updateOne = vi.fn().mockResolvedValue({});
  const createIndex = vi.fn().mockResolvedValue("index");
  getDatabase.mockRejectedValueOnce(new Error("simulated timeout"))
    .mockResolvedValueOnce({ collection: () => ({ createIndex, updateOne }) });

  const outbox = new MongoWhatsAppOutbox();
  expect(getDatabase).not.toHaveBeenCalled();
  await expect(outbox.markDeferred("synthetic-id")).rejects.toThrow("simulated timeout");
  await outbox.markDeferred("synthetic-id");

  expect(getDatabase).toHaveBeenCalledTimes(2);
  expect(createIndex).toHaveBeenCalledTimes(3);
  expect(updateOne).toHaveBeenCalledOnce();
});
