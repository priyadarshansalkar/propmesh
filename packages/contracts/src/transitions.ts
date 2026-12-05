export const shareStates = ["pending", "approved", "declined", "expired", "revoked"] as const;
export const viewingStates = [
  "pending_verification", "pending_confirmation", "confirmed", "completed", "cancelled",
] as const;
export const draftStates = ["draft", "submitted", "changes_requested", "approved", "published"] as const;

type Transitions<State extends string> = Readonly<Record<State, readonly State[]>>;

// Actor-level approval is a pending-to-pending transition. Approval is a separate
// server decision after both votes and all grant predicates pass.
export const shareTransitions = {
  pending: ["pending", "declined", "expired", "revoked"],
  approved: ["expired", "revoked"],
  declined: [],
  expired: [],
  revoked: [],
} as const satisfies Transitions<(typeof shareStates)[number]>;

export const viewingTransitions = {
  pending_verification: ["pending_confirmation", "cancelled"],
  pending_confirmation: ["pending_confirmation", "confirmed", "cancelled"],
  confirmed: ["pending_confirmation", "completed", "cancelled"],
  completed: [],
  cancelled: [],
} as const satisfies Transitions<(typeof viewingStates)[number]>;

export const draftTransitions = {
  draft: ["submitted"],
  submitted: ["changes_requested", "approved"],
  changes_requested: ["submitted"],
  approved: ["draft", "published"],
  published: [],
} as const satisfies Transitions<(typeof draftStates)[number]>;
