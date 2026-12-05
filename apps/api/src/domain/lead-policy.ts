import { projectLead, type LeadMilestone } from "@propmesh/contracts/lead";

export function planLeadAward(awarded: readonly LeadMilestone[], milestone: LeadMilestone) {
  if (awarded.includes(milestone)) return null;

  const previous = projectLead(awarded);
  const next = projectLead([...previous.reasons, milestone]);
  return {
    next,
    crossedHot: previous.band !== "hot" && next.band === "hot",
  };
}
