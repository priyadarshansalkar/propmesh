import { expect, it } from "vitest";
import { ChatResponse, WhatsAppResponse } from "./chat";
import { Lead, ViewingCreate } from "./dtos";

it("rejects off-grid viewing starts", () => {
  const input = { detail_ref: "detail_1", preferred_at: "2026-12-05T10:10:00Z", interest: true,
    consent: true, idempotency_key: "booking_1", revision: 1 };
  expect(ViewingCreate.safeParse(input).success).toBe(false);
  expect(ViewingCreate.safeParse({ ...input, preferred_at: "2026-12-05T10:30:00Z" }).success).toBe(true);
});

it("rejects inconsistent lead projections and duplicate milestones", () => {
  const lead = { request_ref: "request_1", value: 10, band: "cold", reasons: ["area"] };
  expect(Lead.safeParse(lead).success).toBe(true);
  expect(Lead.safeParse({ ...lead, band: "hot" }).success).toBe(false);
  expect(Lead.safeParse({ ...lead, reasons: ["area", "area"] }).success).toBe(false);
});

it("rejects private content and arbitrary URLs in a pending response", () => {
  const response = {
    message_id: "msg_1", revision: 1, filters: null, presentation: { kind: "pending_review" },
    cards: [{ kind: "pending", share_ref: "share_1", area: "Bangsar", beds: 2, rent: 2500, relaxed_label: null }],
  };
  expect(ChatResponse.safeParse(response).success).toBe(true);
  expect(ChatResponse.safeParse({ ...response, presentation: { kind: "text", text: "Private address" } }).success).toBe(false);
  expect(ChatResponse.safeParse({ ...response, presentation: {
    kind: "property_link", detail_ref: "detail_1", url: "https://example.test/",
  } }).success).toBe(false);
});

it("bounds provider buttons and requires a verified card reference for media", () => {
  const response = { message_id: "msg_1", revision: 1, cards: [], filters: null };
  const buttons = Array.from({ length: 4 }, (_, index) => ({ id: "action_" + index, title: "Choose" }));
  expect(WhatsAppResponse.safeParse({ ...response, presentation: { kind: "reply_buttons", text: "Choose", buttons } }).success).toBe(false);
  expect(WhatsAppResponse.safeParse({ ...response, presentation: { kind: "image", detail_ref: "d", photo_ref: "p" } }).success).toBe(false);
});

it("supports each of the five presentation formats on both channels", () => {
  const response = {
    message_id: "msg_1", revision: 1, filters: null,
    cards: [{ kind: "authorized", detail_ref: "d", title: "Listing", area: "Bangsar",
      beds: 2, rent: 2500, relaxed_label: null, photo_refs: ["p"] }],
  };
  for (const presentation of [
    { kind: "text", text: "How can I help?" },
    { kind: "reply_buttons", text: "Interested?", buttons: [{ id: "a", title: "Yes" }] },
    { kind: "selection_list", text: "Pick an area", button_title: "Areas",
      rows: [{ id: "b", title: "Bangsar", description: "Kuala Lumpur" }] },
    { kind: "image", detail_ref: "d", photo_ref: "p" },
    { kind: "property_link", detail_ref: "d" },
  ]) {
    expect(ChatResponse.safeParse({ ...response, presentation }).success).toBe(true);
    expect(WhatsAppResponse.safeParse({ ...response, presentation }).success).toBe(true);
  }
  expect(WhatsAppResponse.safeParse({ ...response, presentation: { kind: "image", detail_ref: "d", photo_ref: "other" } }).success).toBe(false);
  expect(ChatResponse.safeParse({ ...response, presentation: {
    kind: "property_link", detail_ref: "d", url: "https://example.test/",
  } }).success).toBe(false);
  expect(WhatsAppResponse.safeParse({ ...response, presentation: {
    kind: "reply_buttons", text: "Pick", buttons: [{ id: "a", title: "a".repeat(21) }],
  } }).success).toBe(false);
  expect(WhatsAppResponse.safeParse({ ...response, presentation: {
    kind: "selection_list", text: "Pick", button_title: "Choose",
    rows: [{ id: "a", title: "a".repeat(25) }],
  } }).success).toBe(false);
});
