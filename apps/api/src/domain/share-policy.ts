export type ShareProposal = Readonly<{
  requestRef: string;
  requestRevision: number;
  generation: number;
  revision: number;
  listingId: number;
  renterBrokerId: string;
  listingBrokerId: string;
  sessionId: string;
  expiresAt: Date;
  status: "pending" | "approved" | "declined" | "expired" | "revoked";
  approvals: Readonly<{ renter: boolean; listing: boolean }>;
}>;

export type CurrentShareContext = Readonly<{
  requestRef: string;
  requestRevision: number;
  generation: number;
  listingId: number;
  renterBrokerId: string;
  listingBrokerId: string;
  sessionId: string;
  eligible: boolean;
  consent: boolean;
}>;

function isCurrent(share: ShareProposal, current: CurrentShareContext, now: Date): boolean {
  return share.renterBrokerId !== share.listingBrokerId &&
    share.requestRef === current.requestRef && share.requestRevision === current.requestRevision &&
    share.generation === current.generation &&
    share.listingId === current.listingId && share.renterBrokerId === current.renterBrokerId &&
    share.listingBrokerId === current.listingBrokerId && share.sessionId === current.sessionId &&
    current.eligible && current.consent && share.expiresAt.getTime() > now.getTime();
}

export function planShareVote(share: ShareProposal, current: CurrentShareContext, actorBrokerId: string,
  expectedRevision: number, vote: "approve" | "decline", now: Date): ShareProposal | null {
  if (share.status !== "pending" || share.revision !== expectedRevision || !isCurrent(share, current, now)) return null;

  const side = actorBrokerId === share.renterBrokerId ? "renter" :
    actorBrokerId === share.listingBrokerId ? "listing" : null;
  if (side === null) return null;
  if (vote === "decline") return { ...share, revision: share.revision + 1, status: "declined" };
  if (share.approvals[side]) return share;

  const approvals = { ...share.approvals, [side]: true };
  return { ...share, approvals, revision: share.revision + 1,
    status: approvals.renter && approvals.listing ? "approved" : "pending" };
}

export function allowsRestrictedShareRead(share: ShareProposal, current: CurrentShareContext, now: Date): boolean {
  return share.status === "approved" && share.approvals.renter && share.approvals.listing &&
    isCurrent(share, current, now);
}
