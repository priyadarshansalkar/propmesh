import { Inbound } from "@propmesh/contracts/chat";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = Inbound.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  const text = "text" in parsed.data ? parsed.data.text : "";
  return Response.json({ message_id: parsed.data.client_message_id, revision: parsed.data.revision + 1, type: "text", text: text ? "I can help you compare the available listings." : "Choose an option to continue.", cards: [], actions: [], filters: null }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
