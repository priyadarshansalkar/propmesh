import { ViewingSlotStart, viewingSlotMs } from "@propmesh/contracts/common";
import type { viewingStates } from "@propmesh/contracts/transitions";

export type ViewingAgreement = Readonly<{ revision: number; slotAt: string }>;

export type ViewingConfirmation = Readonly<{
  revision: number;
  slotAt: string;
  renter: ViewingAgreement;
  owner: ViewingAgreement;
}>;

export function planViewingConfirmation(state: Readonly<{
  status: (typeof viewingStates)[number];
  revision: number;
  slotAt: string;
  verified: boolean;
  consent: boolean;
  renterAgreement: ViewingAgreement | null;
  ownerAgreement: ViewingAgreement | null;
}>, expectedRevision: number, now: Date): ViewingConfirmation | null {
  if (state.status !== "pending_confirmation" || state.revision !== expectedRevision ||
      !state.verified || !state.consent || !ViewingSlotStart.safeParse(state.slotAt).success) return null;

  const start = Date.parse(state.slotAt);
  const agreed = (proof: ViewingAgreement | null): proof is ViewingAgreement =>
    proof !== null && proof.revision === state.revision &&
    ViewingSlotStart.safeParse(proof.slotAt).success && Date.parse(proof.slotAt) === start;
  if (!(start > now.getTime()) || !agreed(state.renterAgreement) || !agreed(state.ownerAgreement)) return null;

  return { revision: state.revision, slotAt: new Date(start).toISOString(),
    renter: state.renterAgreement, owner: state.ownerAgreement };
}

export function viewingSlotEnd(slotAt: string): string {
  return new Date(Date.parse(ViewingSlotStart.parse(slotAt)) + viewingSlotMs).toISOString();
}
