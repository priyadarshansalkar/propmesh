import { z } from "zod";

export const Reference = z.string().min(1).max(128);
export const Revision = z.int().nonnegative();
export const Instant = z.iso.datetime();
export const viewingSlotMinutes = 30;
export const viewingSlotMs = viewingSlotMinutes * 60_000;
export const ViewingSlotStart = Instant
  .regex(/T[0-9]{2}:(?:00|30)(?::00(?:\.0+)?)?Z$/)
  .refine((value) => Date.parse(value) % viewingSlotMs === 0, "Expected a 30-minute UTC slot start");
export const CursorQuery = z.strictObject({
  cursor: Reference.optional(),
  limit: z.string().regex(/^(?:[1-9]|[1-4][0-9]|50)$/).optional(),
});
export const RevisionBody = z.strictObject({ revision: Revision });
export const Ack = z.strictObject({ ok: z.literal(true) });
export const ApiError = z.strictObject({
  code: z.enum([
    "invalid_request", "unauthenticated", "forbidden", "not_found", "conflict",
    "too_many_requests", "unavailable", "payload_too_large", "unsupported_media_type",
  ]),
  correlation_id: Reference,
  revision: Revision.optional(),
});
