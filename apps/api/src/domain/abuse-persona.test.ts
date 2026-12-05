import { describe, expect, it, vi } from "vitest";
import { guardInbound } from "./abuse-guard";
import { resolvePersona } from "./persona-resolver";

function counter() { let count = 0; return { increment: vi.fn(async () => ++count) }; }
const logger = { info: vi.fn() };

describe("B7 abuse guard", () => {
  it("blocks length and repeated characters without needing a model", async () => {
    expect((await guardInbound("60123456789", "a".repeat(1001), new Date(), counter(), logger)).kind).toBe("block");
    expect((await guardInbound("60123456789", "a".repeat(20), new Date(), counter(), logger)).kind).toBe("block");
    expect((await guardInbound("60123456789", "sooooo good", new Date(), counter(), logger)).kind).toBe("allow");
  });

  it("blocks only the first over-limit message and drops later ones", async () => {
    const calls = { n: 0, async increment() { return ++this.n; } };
    const results = [];
    for (let i = 0; i < 12; i++) results.push(await guardInbound("60123456789", "hello", new Date(), calls, logger));
    expect(results[9].kind).toBe("allow"); expect(results[10]).toMatchObject({ kind: "block" }); expect(results[11]).toMatchObject({ kind: "drop" });
  });
});

describe("B7 persona resolver", () => {
  it("asks unknown senders before creating a user and creates only renters", async () => {
    let user: { id: string; waId: string; role: "renter"; assignedAgentId: string } | null = null;
    const repositories = { users: { async findByWaId() { return user; }, async createRenterOnce(waId: string, assignedAgentId: string) { user = { id: "usr_1", waId, role: "renter", assignedAgentId }; return user; } }, pending: { marked: false, async read() { return this.marked; }, async mark() { this.marked = true; return true; } } };
    expect((await resolvePersona({ waId: "60123456789", messageId: "wamid-1", defaultAgentId: "usr_agent" }, repositories)).reply.buttons).toHaveLength(2);
    expect((await resolvePersona({ waId: "60123456789", messageId: "wamid-2", actionId: "persona:renter", defaultAgentId: "usr_agent" }, repositories)).user?.assignedAgentId).toBe("usr_agent");
  });
});
