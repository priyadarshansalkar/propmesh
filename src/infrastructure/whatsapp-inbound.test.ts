import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createWhatsAppInboundProcessor } from "./whatsapp-inbound";
import type { WhatsAppOutboxPort } from "../channels/whatsapp";

function setup() {
  const users = { findByWaId: vi.fn(async () => null), createRenterOnce: vi.fn(async (waId: string, assignedAgentId: string) => ({ id: "usr_1", waId, role: "renter" as const, assignedAgentId })) };
  const pending = { seen: false, read: vi.fn(async () => pending.seen), mark: vi.fn(async () => { pending.seen = true; return true; }) };
  const counter = { increment: vi.fn(async () => 1) };
  const outbox: WhatsAppOutboxPort & { records: unknown[] } = { records: [], enqueueOnce: vi.fn(async (record) => { outbox.records.push(record); return "created" as const; }), markSending: vi.fn(), markSent: vi.fn(), markDeferred: vi.fn(), markFailed: vi.fn() };
  const runner = { run: vi.fn(async () => ({ text: "Two homes", handoff: false, toolsCalled: [], steps: 1 })) };
  const processor = createWhatsAppInboundProcessor({ users, pending, counter, outbox, runner, defaultAgentId: "usr_agent", logger: { info: vi.fn() }, now: () => new Date("2026-12-05T00:00:00Z") });
  return { processor, users, pending, counter, outbox, runner };
}

describe("WhatsApp inbound orchestration", () => {
  it("asks an unknown sender for persona and does not invoke the model", async () => {
    const { processor, runner, outbox } = setup();
    await processor({ providerMessageId: "wamid-1", sender: "60123456789", timestamp: new Date(), input: { kind: "text", text: "hello" } });
    expect(runner.run).not.toHaveBeenCalled();
    expect(outbox.records).toHaveLength(1);
    expect(outbox.records[0]).toMatchObject({ recipient: "60123456789", payload: { kind: "reply_buttons" } });
  });

  it("creates a renter after the explicit renter action and then runs the agent", async () => {
    const { processor, users, pending, runner, outbox } = setup();
    pending.seen = true;
    await processor({ providerMessageId: "wamid-2", sender: "60123456789", timestamp: new Date(), input: { kind: "action", actionId: "persona:renter", title: "Rent a home" } });
    expect(users.createRenterOnce).toHaveBeenCalledWith("60123456789", "usr_agent");
    expect(runner.run).toHaveBeenCalledOnce();
    expect(outbox.records.length).toBeGreaterThanOrEqual(1);
  });

  it("returns a static reply for unsupported media and never invokes the model", async () => {
    const { processor, runner, outbox } = setup();
    await processor({ providerMessageId: "wamid-3", sender: "60123456789", timestamp: new Date(), input: { kind: "unsupported" } });
    expect(runner.run).not.toHaveBeenCalled();
    expect(outbox.records[0]).toMatchObject({ payload: { kind: "text", text: expect.stringContaining("I can only read text") } });
  });

  it("blocks over-limit input before persona/model work", async () => {
    const { processor, counter, runner, outbox } = setup();
    await processor({ providerMessageId: "wamid-4", sender: "60123456789", timestamp: new Date(), input: { kind: "text", text: "x".repeat(1001) } });
    expect(counter.increment).toHaveBeenCalledOnce();
    expect(runner.run).not.toHaveBeenCalled();
    expect(outbox.records[0]).toMatchObject({ payload: { kind: "text", text: expect.stringContaining("shorter") } });
  });
});
