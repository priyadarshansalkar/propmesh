import { pingDatabase } from "../../infrastructure/mongo";
import { readServerConfig } from "../../infrastructure/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    readServerConfig();
  } catch (error) {
    const message = error instanceof Error ? error.message : "configuration is invalid";
    const variables = [...new Set(message.match(/\b[A-Z][A-Z0-9_]+\b/g) ?? [])];
    return Response.json({ status: "unavailable", configuration: variables }, { status: 503, headers });
  }
  try {
    await pingDatabase();
    return Response.json({ status: "ready" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }
}
