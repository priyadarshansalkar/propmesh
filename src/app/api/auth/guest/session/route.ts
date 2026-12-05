import { routes } from "@propmesh/contracts/routes";
import { guestConfig, issueGuest } from "../../../../../security/renter-guest";
import { renterError, renterJson } from "../../../renter/catalog-response";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const config = guestConfig();
  if (!config) return renterError(503, "unavailable");
  const origin = request.headers.get("origin");
  if (!origin || !config.origins.includes(origin)) return renterError(403, "forbidden");
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return renterError(415, "unsupported_media_type");
  }

  const reader = request.body?.getReader();
  if (!reader) return renterError(400, "invalid_request");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16 * 1024) {
        await reader.cancel();
        return renterError(413, "payload_too_large");
      }
      body += decoder.decode(value, { stream: true });
    }
    if (!routes.guestSession.body.safeParse(JSON.parse(body + decoder.decode())).success) {
      return renterError(400, "invalid_request");
    }
  } catch {
    return renterError(400, "invalid_request");
  }

  const { cookie, csrfToken } = issueGuest(config, origin.startsWith("https://"));
  return renterJson(routes.guestSession.response.parse({ csrf_token: csrfToken }), 200, cookie);
}
