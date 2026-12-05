import { readWhatsAppConfig } from "../../../infrastructure/env";
import { MongoWhatsAppInbox } from "../../../infrastructure/whatsapp-inbox";
import { createDefaultWhatsAppInboundProcessor } from "../../../infrastructure/whatsapp-inbound";
import { constantTimeBytesEqual, normalizePayload, verifySignature, type WhatsAppProcessor } from "../../../channels/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const maxBodyBytes = 256 * 1024;

let inbox: MongoWhatsAppInbox | undefined;
let processor: WhatsAppProcessor | undefined;

function masked(phone: string) { return phone.length <= 4 ? "****" : `${"*".repeat(phone.length - 4)}${phone.slice(-4)}`; }

export function GET(request: Request) {
  let config;
  try { config = readWhatsAppConfig(); } catch { return new Response(null, { status: 403 }); }
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode !== "subscribe" || !token || !challenge || !constantTimeBytesEqual(new TextEncoder().encode(token), new TextEncoder().encode(config.verifyToken))) return new Response(null, { status: 403 });
  return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let config;
  try { config = readWhatsAppConfig(); } catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > maxBodyBytes) return Response.json({ error: "payload_too_large" }, { status: 413 });
  const raw = new Uint8Array(await request.arrayBuffer());
  if (!config.appSecret) return Response.json({ error: "unavailable" }, { status: 503 });
  if (raw.length > maxBodyBytes || !verifySignature(raw, request.headers.get("x-hub-signature-256"), config.appSecret)) return Response.json({ error: "unauthorized" }, { status: 401 });
  let payload: unknown;
  try { payload = JSON.parse(new TextDecoder().decode(raw)); } catch { return new Response(null, { status: 200 }); }
  const normalized = normalizePayload(payload);
  if (!normalized || normalized.messages.length === 0) return new Response(null, { status: 200 });
  try {
    const processMessage = (processor ??= createDefaultWhatsAppInboundProcessor());
    const store = (inbox ??= new MongoWhatsAppInbox());
    for (const message of normalized.messages) {
      const result = await store.acceptOnce({ providerMessageId: message.providerMessageId, receiverId: normalized.receiverId, message, receivedAt: new Date(), status: "received", attempts: 0, lockedUntil: null, lastError: null });
      if (result === "accepted") {
        void store.markStatus(message.providerMessageId, "processing")
          .then(() => processMessage(message))
          .then(() => store.markStatus(message.providerMessageId, "done"))
          .catch(async () => {
            try {
              await store.markStatus(message.providerMessageId, "failed");
            } catch {
              console.error("whatsapp failure status could not be saved");
            }
            console.error("whatsapp processing failed", { sender: masked(message.sender) });
          });
      }
    }
  } catch (error) {
    console.error("whatsapp inbox operation failed", {
      errorType: error instanceof Error ? error.name : "unknown",
    });
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return new Response(null, { status: 200 });
}
