export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ error: "authentication_required" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
}
