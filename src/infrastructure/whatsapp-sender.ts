import "server-only";
import { readWhatsAppConfig } from "./env";
import type { WhatsAppOutboundPayload } from "../channels/whatsapp";

export function createWhatsAppGraphSender() {
  const config = readWhatsAppConfig();
  return { async send(recipient: string, payload: WhatsAppOutboundPayload) {
    const body = payload.kind === "text" ? { messaging_product: "whatsapp", to: recipient, type: "text", text: { body: payload.text } } : { messaging_product: "whatsapp", to: recipient, type: "interactive", interactive: { type: "button", body: { text: payload.text }, action: { buttons: payload.buttons.map((button) => ({ type: "reply", reply: button })) } } };
    const response = await fetch(`https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`, { method: "POST", headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error(`whatsapp_graph_${response.status}`);
    const result = await response.json() as { messages?: readonly { id?: string }[] };
    const id = result.messages?.[0]?.id;
    if (!id) throw new Error("whatsapp_graph_missing_message_id");
    return id;
  } };
}
