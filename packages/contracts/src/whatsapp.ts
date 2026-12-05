import { z } from "zod";

const messageText = z.strictObject({ body: z.string().max(4000) });
const interactive = z.strictObject({
  type: z.enum(["button_reply", "list_reply"]),
  button_reply: z.strictObject({ id: z.string().min(1).max(256), title: z.string().max(200) }).optional(),
  list_reply: z.strictObject({ id: z.string().min(1).max(256), title: z.string().max(200), description: z.string().max(500).optional() }).optional(),
});

export const WhatsAppMessage = z.object({
  id: z.string().min(1).max(256),
  from: z.string().regex(/^[0-9]+$/).max(32),
  timestamp: z.string().regex(/^[0-9]+$/),
  type: z.string().min(1).max(32),
  text: messageText.optional(),
  interactive: interactive.optional(),
});

export const WhatsAppPayload = z.strictObject({
  object: z.string(),
  entry: z.array(z.unknown()).max(50),
});

export type WhatsAppMessage = z.infer<typeof WhatsAppMessage>;
export type WhatsAppPayload = z.infer<typeof WhatsAppPayload>;
