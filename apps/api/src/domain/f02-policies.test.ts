import { describe, expect, it, vi } from "vitest";
import { isCurrentWork, processBeforeAi } from "./conversation-policy";
import { planLeadAward } from "./lead-policy";
import { allowsRestrictedShareRead, planShareVote, type ShareProposal } from "./share-policy";
import { planViewingConfirmation, viewingSlotEnd } from "./viewing-policy";
import { leadWeights, type LeadMilestone } from "@propmesh/contracts/lead";

const now = new Date("2026-12-05T09:00:00Z");

describe("viewing policy", () => {
  const slotAt = "2026-12-05T10:00:00Z";
  const agreement = { revision: 4, slotAt };
  const state = { status: "pending_confirmation" as const, revision: 4, slotAt, verified: true,
    consent: true, renterAgreement: agreement, ownerAgreement: agreement };

  it("accepts adjacent slots and rejects overlapping off-grid proposals", () => {
    const confirmation = planViewingConfirmation(state, 4, now);
    expect(confirmation?.slotAt).toBe("2026-12-05T10:00:00.000Z");
    const next = "2026-12-05T10:30:00Z";
    expect(viewingSlotEnd(slotAt)).toBe(new Date(next).toISOString());
    const overlap = "2026-12-05T10:10:00Z";
    expect(planViewingConfirmation({ ...state, slotAt: overlap, renterAgreement: { revision: 4, slotAt: overlap },
      ownerAgreement: { revision: 4, slotAt: overlap } }, 4, now)).toBeNull();
  });

  it("requires current agreement from both parties and live verification and consent", () => {
    expect(planViewingConfirmation(state, 3, now)).toBeNull();
    expect(planViewingConfirmation({ ...state, verified: false }, 4, now)).toBeNull();
    expect(planViewingConfirmation({ ...state, consent: false }, 4, now)).toBeNull();
    expect(planViewingConfirmation({ ...state, ownerAgreement: null }, 4, now)).toBeNull();
    expect(planViewingConfirmation({ ...state, renterAgreement: { ...agreement, revision: 3 } }, 4, now)).toBeNull();
    expect(planViewingConfirmation(state, 4, new Date(slotAt))).toBeNull();
  });
});

describe("share policy", () => {
  const context = {
    requestRef: "request", requestRevision: 7, generation: 1, listingId: 42, renterBrokerId: "renter",
    listingBrokerId: "listing", sessionId: "session", eligible: true, consent: true,
  };
  const pending: ShareProposal = {
    ...context, revision: 0, status: "pending", expiresAt: new Date("2026-12-05T10:00:00Z"),
    approvals: { renter: false, listing: false },
  };

  it("finalizes only the second distinct vote in the same planned update", () => {
    const first = planShareVote(pending, context, "renter", 0, "approve", now);
    expect(first?.status).toBe("pending");
    if (!first) throw new Error("expected first vote");
    expect(allowsRestrictedShareRead(first, context, now)).toBe(false);
    expect(planShareVote(first, context, "renter", 1, "approve", now)).toBe(first);
    expect(planShareVote(first, context, "outsider", 1, "approve", now)).toBeNull();
    expect(planShareVote(first, context, "listing", 0, "approve", now)).toBeNull();
    const final = planShareVote(first, context, "listing", 1, "approve", now);
    expect(final?.status).toBe("approved");
    if (!final) throw new Error("expected final vote");
    expect(allowsRestrictedShareRead(final, context, now)).toBe(true);
    expect(allowsRestrictedShareRead(final, { ...context, requestRef: "other" }, now)).toBe(false);
    expect(allowsRestrictedShareRead(final, { ...context, requestRevision: 8 }, now)).toBe(false);
    expect(allowsRestrictedShareRead(final, { ...context, generation: 2 }, now)).toBe(false);
    expect(allowsRestrictedShareRead(final, { ...context, sessionId: "other" }, now)).toBe(false);
    expect(allowsRestrictedShareRead(final, { ...context, eligible: false }, now)).toBe(false);
    expect(allowsRestrictedShareRead(final, { ...context, consent: false }, now)).toBe(false);
    expect(allowsRestrictedShareRead(final, context, pending.expiresAt)).toBe(false);
  });

  it("rejects a stale request during voting and allows a participant to decline", () => {
    expect(planShareVote(pending, { ...context, requestRevision: 8 }, "renter", 0, "approve", now)).toBeNull();
    expect(planShareVote(pending, context, "listing", 0, "decline", now)?.status).toBe("declined");
  });
});

it("awards each domain milestone once and crosses hot once", () => {
  let awarded: readonly LeadMilestone[] = [];
  let hot = 0;
  let score = 0;
  for (const milestone of Object.keys(leadWeights) as LeadMilestone[]) {
    const award = planLeadAward(awarded, milestone);
    if (!award) throw new Error("expected new milestone");
    if (award.crossedHot) hot++;
    awarded = award.next.reasons;
    score = award.next.value;
    expect(planLeadAward(awarded, milestone)).toBeNull();
  }
  expect(hot).toBe(1);
  expect(score).toBe(100);
});

describe("STOP policy", () => {
  it("persists before AI and invalidates work and actions across resume", async () => {
    const persist = vi.fn(async () => "applied" as const);
    const ai = vi.fn(async () => "model");
    await expect(processBeforeAi({ kind: "text", text: "  ＳＴＯＰ " }, persist, ai)).resolves.toEqual({ kind: "opted_out" });
    expect(persist).toHaveBeenCalledOnce();
    expect(ai).not.toHaveBeenCalled();
    const queued = { generation: 1, revision: 7 };
    expect(isCurrentWork({ ...queued, optedOut: false }, queued)).toBe(true);
    expect(isCurrentWork({ ...queued, optedOut: true }, queued)).toBe(false);
    expect(isCurrentWork({ ...queued, generation: 2, optedOut: false }, queued)).toBe(false);
    expect(isCurrentWork({ ...queued, revision: 8, optedOut: false }, queued)).toBe(false);
  });

  it("fails closed on persistence errors and uses exact STOP commands", async () => {
    const persist = vi.fn(async () => { throw new Error("no write"); });
    const ai = vi.fn(async () => "model");
    await expect(processBeforeAi({ kind: "text", text: "unsubscribe" }, persist, ai)).rejects.toThrow("no write");
    expect(ai).not.toHaveBeenCalled();
    await expect(processBeforeAi({ kind: "opt_out" }, async () => "conflict", ai)).resolves.toEqual({ kind: "conflict" });
    expect(ai).not.toHaveBeenCalled();
    await expect(processBeforeAi({ kind: "text", text: "bus stop" }, persist, ai)).resolves.toEqual({ kind: "continue", value: "model" });
  });
});
