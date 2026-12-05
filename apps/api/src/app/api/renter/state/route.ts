import { routes } from "@propmesh/contracts/routes";
import { renterJson, withRenterCatalog } from "../catalog-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withRenterCatalog(request, (details) => renterJson(routes.renterState.response.parse({
    filters: { area: null, budget_max: null, bedrooms: null, property_type: null, must_have: [], nice_to_have: [] },
    cards: details.map(({ card }) => card),
    revision: 0,
  })));
}
