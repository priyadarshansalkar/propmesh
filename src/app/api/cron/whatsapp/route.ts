import { readServerConfig } from "../../../../infrastructure/env";
import { MongoWhatsAppInbox } from "../../../../infrastructure/whatsapp-inbox";
import { MongoWhatsAppOutbox } from "../../../../infrastructure/whatsapp-outbox";
import { createDefaultWhatsAppInboundProcessor } from "../../../../infrastructure/whatsapp-inbound";
import { createWhatsAppGraphSender } from "../../../../infrastructure/whatsapp-sender";
import { dispatchOutboxOnce, processInboxOnce } from "../../../../infrastructure/whatsapp-worker";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  let config; try { config = readServerConfig(); } catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
  if (request.headers.get("authorization") !== `Bearer ${config.CRON_SECRET}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  try { const inbox = new MongoWhatsAppInbox(); const outbox = new MongoWhatsAppOutbox(); const processed = await processInboxOnce(inbox, createDefaultWhatsAppInboundProcessor()); let sent = 0; for (const record of await outbox.listPending(20)) if (await dispatchOutboxOnce(outbox, createWhatsAppGraphSender(), record) === "sent") sent++; return Response.json({ ok: true, processed, sent }); } catch (error) { console.error("whatsapp worker failed", error instanceof Error ? error.message : "unknown"); return Response.json({ error: "worker_failed" }, { status: 503 }); }
}
