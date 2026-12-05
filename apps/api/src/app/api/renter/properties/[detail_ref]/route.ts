import { findListing, publicListing } from "../../../../../lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ detail_ref: string }> }) {
  const { detail_ref } = await context.params;
  const listing = findListing(detail_ref);
  if (!listing) return Response.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return Response.json({ ...publicListing(listing), neighbourhood_summary: listing.neighbourhood_summary, synthetic: listing.synthetic }, { headers: { "Cache-Control": "private, no-store" } });
}
