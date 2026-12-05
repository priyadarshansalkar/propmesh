import { z } from "zod";
import { Reference, Revision } from "./common";

const area = z.string().min(1).max(80);
export const Filters = z.strictObject({
  area: area.nullable(),
  budget_max: z.int().positive().max(100000).nullable(),
  bedrooms: z.int().min(0).max(20).nullable(),
  property_type: z.enum(["apartment", "landed"]).nullable(),
  must_have: z.array(z.string().max(80)).max(20),
  nice_to_have: z.array(z.string().max(80)).max(20),
});
const coarse = { area, beds: z.int().nonnegative(), rent: z.int().positive(), relaxed_label: z.string().max(160).nullable() };
export const PendingCard = z.strictObject({ kind: z.literal("pending"), share_ref: Reference, ...coarse });
export const AuthorizedCard = z.strictObject({
  kind: z.literal("authorized"), detail_ref: Reference, title: z.string().max(160),
  ...coarse, photo_refs: z.array(Reference).max(10),
});
export const Action = z.strictObject({
  id: Reference, label: z.string().min(1).max(80), kind: z.enum(["choose", "confirm", "navigate", "refine", "upload"]),
});

const text = z.strictObject({ kind: z.literal("text"), text: z.string().min(1).max(4000) });
const pending = z.strictObject({ kind: z.literal("pending_review") });
const image = z.strictObject({ kind: z.literal("image"), detail_ref: Reference, photo_ref: Reference });
const link = z.strictObject({ kind: z.literal("property_link"), detail_ref: Reference });

function buttons(textLimit: number, titleLimit: number, count: number) {
  return z.strictObject({
    kind: z.literal("reply_buttons"),
    text: z.string().min(1).max(textLimit),
    buttons: z.array(z.strictObject({ id: Reference, title: z.string().min(1).max(titleLimit) })).min(1).max(count)
      .refine((items) => new Set(items.map((item) => item.id)).size === items.length),
  });
}

function list(titleLimit: number, descriptionLimit: number) {
  return z.strictObject({
    kind: z.literal("selection_list"),
    text: z.string().min(1).max(1024),
    button_title: z.string().min(1).max(20),
    rows: z.array(z.strictObject({
      id: Reference, title: z.string().min(1).max(titleLimit),
      description: z.string().max(descriptionLimit).optional(),
    })).min(1).max(10).refine((items) => new Set(items.map((item) => item.id)).size === items.length),
  });
}

const base = z.strictObject({
  message_id: Reference, revision: Revision, filters: Filters.nullable(),
  cards: z.array(z.discriminatedUnion("kind", [PendingCard, AuthorizedCard])).max(3),
});
const webPresentation = z.discriminatedUnion("kind", [text, buttons(4000, 80, 10), list(80, 160), image, link, pending]);
const waPresentation = z.discriminatedUnion("kind", [text, buttons(1024, 20, 3), list(24, 72), image, link, pending]);

type Envelope = z.output<typeof base> & { presentation: z.output<typeof webPresentation> };

function hasSafePresentation({ cards, presentation }: Envelope) {
  const hasPending = cards.some((card) => card.kind === "pending");
  if (hasPending || presentation.kind === "pending_review") {
    return hasPending && cards.every((card) => card.kind === "pending") && presentation.kind === "pending_review";
  }
  if (presentation.kind === "image" || presentation.kind === "property_link") {
    return cards.some((card) => card.kind === "authorized" && card.detail_ref === presentation.detail_ref &&
      (presentation.kind === "property_link" || card.photo_refs.includes(presentation.photo_ref)));
  }
  return true;
}

export const ChatResponse = base.extend({ presentation: webPresentation }).refine(hasSafePresentation);
export const WhatsAppResponse = base.extend({ presentation: waPresentation }).refine(hasSafePresentation);
export const Inbound = z.union([
  z.strictObject({ client_message_id: Reference, revision: Revision, text: z.string().min(1).max(1000) }),
  z.strictObject({ client_message_id: Reference, revision: Revision, action_id: Reference }),
]);
export type ChatResponse = z.infer<typeof ChatResponse>;
export type WhatsAppResponse = z.infer<typeof WhatsAppResponse>;
export type Filters = z.infer<typeof Filters>;

export function projectPendingCard({
  share_ref, area, beds, rent, relaxed_label,
}: Omit<z.input<typeof PendingCard>, "kind">): z.output<typeof PendingCard> {
  return PendingCard.parse({ kind: "pending", share_ref, area, beds, rent, relaxed_label });
}
