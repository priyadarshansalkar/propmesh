import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const cookieName = "propmesh_guest";
const lifetime = 2 * 60 * 60;
const brokerPattern = /^brk_[a-zA-Z0-9_-]{1,60}$/;

export function guestConfig() {
  const { SESSION_SECRET: secret, DEFAULT_AGENT_ID: brokerId, APP_ALLOWED_ORIGINS, APP_ENV, VERCEL } = process.env;
  // This read-only synthetic catalog slice has no distributed gateway rate limiter yet.
  if (APP_ENV !== "local" || VERCEL === "1" || !secret || secret.length < 32 ||
      !brokerId || !brokerPattern.test(brokerId) || !APP_ALLOWED_ORIGINS) return null;
  const origins = APP_ALLOWED_ORIGINS.split(",").map((origin) => origin.trim());
  return { secret, brokerId, origins };
}

type GuestConfig = NonNullable<ReturnType<typeof guestConfig>>;

function sign(config: GuestConfig, purpose: string, value: string) {
  return createHmac("sha256", config.secret).update(JSON.stringify([purpose, config.brokerId, value])).digest("base64url");
}

export function issueGuest(config: GuestConfig, secure: boolean) {
  const value = `${randomUUID()}.${Math.floor(Date.now() / 1000) + lifetime}`;
  return {
    cookie: `${cookieName}=${value}.${sign(config, "session", value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${lifetime}${secure ? "; Secure" : ""}`,
    csrfToken: sign(config, "csrf", value),
  };
}

export function hasGuest(request: Request, config: GuestConfig) {
  const cookies = (request.headers.get("cookie") ?? "").split(";").map((part) => part.trim())
    .filter((part) => part.startsWith(cookieName + "="));
  if (cookies.length !== 1) return false;
  const match = /^([a-f0-9-]{36})\.(\d{10})\.([\w-]{43})$/.exec(cookies[0]?.slice(cookieName.length + 1) ?? "");
  if (!match || Number(match[2]) <= Math.floor(Date.now() / 1000)) return false;
  return timingSafeEqual(Buffer.from(match[3]!), Buffer.from(sign(config, "session", `${match[1]}.${match[2]}`)));
}
