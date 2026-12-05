import { z } from "zod";

const originSchema = z.url().regex(/^https?:\/\/[^/?#@\\\s%]+\/?$/i);

export function apiOrigin(value: string | undefined, hosted: boolean): string {
  const result = originSchema.safeParse(value ?? (hosted ? undefined : "http://localhost:3000"));
  if (!result.success) throw new Error("API_ORIGIN must be an HTTP(S) origin");

  const url = new URL(result.data);
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  if ((hosted || !local) && url.protocol !== "https:") {
    throw new Error("API_ORIGIN requires HTTPS outside local development");
  }
  return url.origin;
}
