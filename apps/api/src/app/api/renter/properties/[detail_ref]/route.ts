export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ detail_ref: string }> }) {
  await context.params;
  return Response.json({ error: "authentication_required" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
}
