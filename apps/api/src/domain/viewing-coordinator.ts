export type ViewingStatus = "requested" | "confirmed" | "declined" | "cancelled" | "completed" | "no_show" | "handed_off";
export type ListingSource = "own" | "network";
export type ViewingState = Readonly<{ status: ViewingStatus; source: ListingSource; rescheduleCount: number; slotId: string | null; declineReason?: "slot_taken" | "agent_declined" }>;
export type ViewingPlan = Readonly<{ status: ViewingStatus; source: ListingSource; approverAgentId: string | null; slotId: string | null; relaxedMatch: boolean; rescheduleCount: number }>;

export function planViewingRequest(input: Readonly<{ source: ListingSource; listingAgentId: string; assignedAgentId: string; slotId: string; relaxedMatch: boolean; renterConfirmedRelaxed?: boolean; rescheduleCount?: number }>): ViewingPlan | { kind: "relaxed_confirmation_required" } | { kind: "not_visible" } {
  if (input.source === "network" && input.listingAgentId === input.assignedAgentId) return { kind: "not_visible" };
  if (input.relaxedMatch && input.renterConfirmedRelaxed !== true) return { kind: "relaxed_confirmation_required" };
  return { status: input.source === "network" ? "handed_off" : "requested", source: input.source, approverAgentId: input.source === "own" ? input.assignedAgentId : null, slotId: input.source === "own" ? input.slotId : null, relaxedMatch: input.relaxedMatch, rescheduleCount: input.rescheduleCount ?? 0 };
}

export function planAgentDecision(state: ViewingState, agentId: string, listingAgentId: string, decision: "accept" | "decline", slotClaimed: boolean): ViewingState | { kind: "forbidden" | "invalid_transition" | "slot_taken" } {
  if (state.source !== "own" || agentId !== listingAgentId) return { kind: "forbidden" };
  if (state.status !== "requested") return { kind: "invalid_transition" };
  if (decision === "decline") return { ...state, status: "declined", declineReason: "agent_declined" };
  if (!slotClaimed) return { ...state, status: "declined", declineReason: "slot_taken" };
  return { ...state, status: "confirmed" };
}

export function planCancel(state: ViewingState): ViewingState | { kind: "invalid_transition" | "network_handoff" } {
  if (state.source === "network" && state.status === "handed_off") return { kind: "network_handoff" };
  if (state.status !== "requested" && state.status !== "confirmed") return { kind: "invalid_transition" };
  return { ...state, status: "cancelled" };
}

export function planReschedule(state: ViewingState, nextSlotId: string): ViewingState | { kind: "third_reschedule_handoff" | "invalid_transition" | "network_handoff" } {
  if (state.source === "network" || state.status === "handed_off") return { kind: "network_handoff" };
  if (state.status !== "requested" && state.status !== "confirmed") return { kind: "invalid_transition" };
  if (state.rescheduleCount >= 2) return { kind: "third_reschedule_handoff" };
  return { status: "requested", source: "own", rescheduleCount: state.rescheduleCount + 1, slotId: nextSlotId };
}

export type ViewingSlot = Readonly<{ slotId: string; start: Date; end: Date; status: "open" | "booked" }>;

export function generateViewingSlots(now: Date, propertyId: string): readonly ViewingSlot[] {
  const slots: ViewingSlot[] = [];
  const malaysiaNow = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const year = malaysiaNow.getUTCFullYear();
  const month = malaysiaNow.getUTCMonth();
  const day = malaysiaNow.getUTCDate();
  for (let offset = 0; offset < 7; offset++) {
    for (let hour = 9; hour <= 19; hour++) {
      const start = new Date(Date.UTC(year, month, day + offset, hour - 8, 0, 0));
      if (start <= now) continue;
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      slots.push({ slotId: `${propertyId}:${start.toISOString()}`, start, end, status: "open" });
    }
  }
  return slots;
}

export function formatViewingSlot(start: Date): string {
  return start.toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
}
