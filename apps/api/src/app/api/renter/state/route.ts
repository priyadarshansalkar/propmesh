import { findListing, publicListing } from "../../../../lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const cards = [412, 388, 95].flatMap((id) => { const listing = findListing(`listing_${id}`); return listing ? [publicListing(listing)] : []; });
  return Response.json({ filters: null, cards, revision: 0 }, { headers: { "Cache-Control": "private, no-store" } });
}
