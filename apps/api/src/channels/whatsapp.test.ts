import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { normalizePayload, verifySignature } from "./whatsapp";

describe("WhatsApp boundary", () => {
  const raw = new TextEncoder().encode('{"object":"whatsapp_business_account"}');

  it("verifies the exact raw body and rejects altered bytes", () => {
    const signature = `sha256=${createHmac("sha256", "secret").update(raw).digest("hex")}`;
    expect(verifySignature(raw, signature, "secret")).toBe(true);
    expect(verifySignature(new TextEncoder().encode('{ "object":"whatsapp_business_account" }'), signature, "secret")).toBe(false);
    expect(verifySignature(raw, "sha256=not-hex", "secret")).toBe(false);
  });

  it.each([
    [null, "missing header"],
    ["sha256=" + "0".repeat(63), "wrong length"],
    ["sha256=" + "g".repeat(64), "non-hex"],
    ["sha256=" + "0".repeat(64), "wrong signature"],
  ])("rejects %s (%s)", (header, label) => {
    void label;
    expect(verifySignature(raw, header, "secret")).toBe(false);
  });

  it("normalizes text, button, list, and unsupported messages", () => {
    const result = normalizePayload({ object: "whatsapp_business_account", entry: [{ changes: [{ value: { metadata: { phone_number_id: "phone-id" }, messages: [
      { id: "wamid.text", from: "60123456789", timestamp: "1796461200", type: "text", text: { body: "hello" } },
      { id: "wamid.button", from: "60123456789", timestamp: "1796461201", type: "interactive", interactive: { type: "button_reply", button_reply: { id: "yes", title: "Yes" } } },
      { id: "wamid.list", from: "60123456789", timestamp: "1796461202", type: "interactive", interactive: { type: "list_reply", list_reply: { id: "area", title: "Bangsar" } } },
      { id: "wamid.image", from: "60123456789", timestamp: "1796461203", type: "image" },
    ] } }] }] });
    expect(result?.receiverId).toBe("phone-id");
    expect(result?.messages.map((message) => message.input.kind)).toEqual(["text", "action", "action", "unsupported"]);
    expect(result?.messages[1].input).toEqual({ kind: "action", actionId: "yes", title: "Yes" });
  });

  it("returns null for malformed or non-WhatsApp payloads and ignores status-only changes", () => {
    expect(normalizePayload(null)).toBeNull();
    expect(normalizePayload({ object: "other", entry: [] })).toBeNull();
    expect(normalizePayload({ object: "whatsapp_business_account", entry: [{ changes: [{ value: { statuses: [{ id: "status-1" }] } }] }] })).toEqual({ receiverId: "unknown", messages: [] });
  });

  it("uses the signature over the original bytes, not re-serialized JSON", () => {
    const original = new TextEncoder().encode('{"b":2,"a":1}');
    const signature = `sha256=${createHmac("sha256", "secret").update(original).digest("hex")}`;
    expect(verifySignature(original, signature, "secret")).toBe(true);
    expect(verifySignature(new TextEncoder().encode(JSON.stringify({ a: 1, b: 2 })), signature, "secret")).toBe(false);
  });
});
