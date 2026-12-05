import "server-only";
import { z } from "zod";

const mongoConfig = z.strictObject({
  uri: z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s]+$/),
  database: z.string().regex(/^[a-zA-Z0-9_-]{1,63}$/),
});

export function readMongoConfig() {
  const result = mongoConfig.safeParse({
    uri: process.env.MONGODB_URI,
    database: process.env.MONGODB_DB,
  });
  if (!result.success) throw new Error("Invalid MongoDB configuration");
  return result.data;
}

export function readWhatsAppConfig() {
  const result = z.strictObject({ verifyToken: z.string().min(1), appSecret: z.string().min(1) }).safeParse({ verifyToken: process.env.WHATSAPP_VERIFY_TOKEN, appSecret: process.env.WHATSAPP_APP_SECRET });
  if (!result.success) throw new Error("Invalid WhatsApp configuration");
  return result.data;
}
