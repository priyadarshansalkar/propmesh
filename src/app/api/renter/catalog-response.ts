import { randomUUID } from "node:crypto";
import { ApiError } from "@propmesh/contracts/common";
import { demoRenterCatalog } from "../../../infrastructure/demo-renter-catalog";
import { isVercelDeployment } from "../../../infrastructure/env";
import { readRenterCatalog } from "../../../infrastructure/renter-catalog";
import { guestConfig, hasGuest } from "../../../security/renter-guest";

type ErrorCode = (typeof ApiError)["_output"]["code"];

export function renterJson(body: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(body, { status, headers });
}

export function renterError(status: number, code: ErrorCode) {
  return renterJson(ApiError.parse({ code, correlation_id: randomUUID() }), status);
}

export async function withRenterCatalog(request: Request, read: (details: Awaited<ReturnType<typeof readRenterCatalog>>) => Response) {
  const hasQuery = Boolean(new URL(request.url).search);
  if (isVercelDeployment()) {
    // The public demo has no repository, credentials, or guest identity.
    return hasQuery ? renterError(400, "invalid_request") : read(demoRenterCatalog);
  }

  const config = guestConfig();
  if (!config) return renterError(503, "unavailable");
  if (!hasGuest(request, config)) return renterError(401, "unauthenticated");
  if (hasQuery) return renterError(400, "invalid_request");

  try {
    return read(await readRenterCatalog(config.brokerId, config.secret));
  } catch {
    return renterError(503, "unavailable");
  }
}
