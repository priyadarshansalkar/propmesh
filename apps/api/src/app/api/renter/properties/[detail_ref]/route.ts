import { renterError, renterJson, withRenterCatalog } from "../../catalog-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ detail_ref: string }> }) {
  const { detail_ref } = await context.params;
  return withRenterCatalog(request, (details) => {
    const detail = details.find(({ card }) => card.detail_ref === detail_ref);
    return detail ? renterJson(detail) : renterError(404, "not_found");
  });
}
