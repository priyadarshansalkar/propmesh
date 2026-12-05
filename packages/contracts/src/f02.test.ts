import { describe, expect, it } from "vitest";
import { AuthorizedCard, PendingCard, projectPendingCard } from "./chat";
import { indexPlan } from "../../../scripts/indexes";
import { routes } from "./routes";
import { shareTransitions, viewingTransitions } from "./transitions";

describe("contract freeze", () => {
  const publicFields = {
    share_ref: "share_opaque", area: "Bangsar", beds: 2, rent: 2500, relaxed_label: null,
  };

  it("projects only coarse fields and rejects expanded pending payloads", () => {
    const privateFields = { ...publicFields, title: "Private", listing_id: 95, photo_refs: ["private"] };
    const card = projectPendingCard(privateFields);
    expect(card).toEqual({ kind: "pending", ...publicFields });
    for (const field of ["title", "listing_id", "photo_refs", "address", "broker_id", "contact"]) {
      expect(PendingCard.safeParse({ ...card, [field]: "private" }).success).toBe(false);
    }
    expect(AuthorizedCard.safeParse(card).success).toBe(false);
  });

  it("uses unique routes and applies CSRF to browser mutations except guest bootstrap", () => {
    const keys = Object.values(routes).map((route) => route.method + " " + route.path);
    expect(new Set(keys).size).toBe(keys.length);
    for (const route of Object.values(routes)) {
      if (route.method !== "GET" && route.access !== "provider" && route !== routes.guestSession) {
        expect(route.csrf).toBe(true);
      }
    }
  });

  it("rejects actor injection, empty patches and combined chat text and actions", () => {
    expect(routes.shareApprove.body.safeParse({ revision: 1, broker_id: "actor" }).success).toBe(false);
    expect(routes.renterFilters.body.safeParse({ revision: 1, patch: {} }).success).toBe(false);
    expect(routes.chatMessage.body.safeParse({
      revision: 1, client_message_id: "msg", text: "hello", action_id: "act",
    }).success).toBe(false);
  });

  it("uses tenant-scoped dedupe and enforces exact confirmed-slot uniqueness", () => {
    const dedupe = indexPlan.messages[0];
    expect(Object.keys(dedupe.key)).toEqual(["broker_id", "channel", "receiver_scope", "channel_msg_id"]);
    expect(dedupe.unique).toBe(true);
    const slots = indexPlan.viewings[2];
    expect(Object.keys(slots.key)).toEqual(["listing_id", "slot_at"]);
    expect(slots.partialFilterExpression).toEqual({ status: "confirmed" });
    expect(slots.unique).toBe(true);
    for (const definitions of Object.values(indexPlan)) {
      expect(new Set(definitions.map((index) => index.name)).size).toBe(definitions.length);
      for (const index of definitions) {
        if ("expireAfterSeconds" in index) expect(Object.keys(index.key)).toHaveLength(1);
      }
    }
  });

  it("keeps approval independent and viewing confirmation gated", () => {
    expect(shareTransitions.pending).not.toContain("approved");
    expect(viewingTransitions.pending_verification).not.toContain("confirmed");
    expect(viewingTransitions.completed).toEqual([]);
  });
});
