import { describe, expect, it } from "vitest";
import { formatViewingSlot, generateViewingSlots, planAgentDecision, planCancel, planReschedule, planViewingRequest, type ViewingState } from "./viewing-coordinator";

const now = new Date("2026-12-05T00:00:00.000Z");
const own: ViewingState = { status: "requested", source: "own", rescheduleCount: 0, slotId: "slot-1" };

describe("viewing coordinator", () => {
  it("plans own requests and network handoff without holding a network slot", () => {
    expect(planViewingRequest({ source: "own", listingAgentId: "agent-a", assignedAgentId: "agent-a", slotId: "slot-1", relaxedMatch: false })).toMatchObject({ status: "requested", approverAgentId: "agent-a", slotId: "slot-1" });
    expect(planViewingRequest({ source: "network", listingAgentId: "agent-b", assignedAgentId: "agent-a", slotId: "slot-1", relaxedMatch: false })).toMatchObject({ status: "handed_off", approverAgentId: null, slotId: null });
  });

  it("requires relaxed-match confirmation and handles agent decisions", () => {
    expect(planViewingRequest({ source: "own", listingAgentId: "agent-a", assignedAgentId: "agent-a", slotId: "slot-1", relaxedMatch: true, renterConfirmedRelaxed: false })).toEqual({ kind: "relaxed_confirmation_required" });
    expect(planAgentDecision(own, "agent-a", "agent-a", "accept", true)).toMatchObject({ status: "confirmed" });
    expect(planAgentDecision(own, "agent-other", "agent-a", "accept", true)).toEqual({ kind: "forbidden" });
    expect(planAgentDecision(own, "agent-a", "agent-a", "accept", false)).toMatchObject({ status: "declined", declineReason: "slot_taken" });
  });

  it("cancels and hands off on the third reschedule", () => {
    expect(planCancel({ ...own, status: "confirmed" })).toMatchObject({ status: "cancelled" });
    expect(planReschedule(own, "slot-2")).toMatchObject({ status: "requested", rescheduleCount: 1, slotId: "slot-2" });
    expect(planReschedule({ ...own, rescheduleCount: 2 }, "slot-3")).toEqual({ kind: "third_reschedule_handoff" });
  });

  it("generates future one-hour Malaysia slots from 09:00 through 19:00", () => {
    const slots = generateViewingSlots(now, "property-1");
    expect(slots).toHaveLength(7 * 11);
    expect(slots[0].start.toISOString()).toBe("2026-12-05T01:00:00.000Z");
    expect(slots[0].end.getTime() - slots[0].start.getTime()).toBe(60 * 60 * 1000);
    expect(formatViewingSlot(slots[0].start)).toContain("5 Dec");
  });
});
