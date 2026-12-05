import { z } from "zod";

export const leadWeights = {
  started: 5, area: 10, budget: 10, bedrooms: 5, matches: 10, detail: 10,
  interest: 20, viewing_request: 20, verified: 10,
} as const;

export type LeadMilestone = keyof typeof leadWeights;
export const LeadMilestone = z.enum(Object.keys(leadWeights) as LeadMilestone[]);

export function projectLead(milestones: readonly LeadMilestone[]) {
  const seen = new Set(milestones);
  const reasons = (Object.keys(leadWeights) as LeadMilestone[]).filter((key) => seen.has(key));
  const value = Math.min(100, reasons.reduce((total, reason) => total + leadWeights[reason], 0));
  const band = value >= 75 ? "hot" : value >= 40 ? "warm" : "cold";
  return { reasons, value, band } as const;
}
