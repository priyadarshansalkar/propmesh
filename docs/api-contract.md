# Shared API contract — draft to freeze in F02
Zod schemas in packages/contracts; backend validates every boundary. Do not expose internal IDs for renter auth. All mutation payloads strict; request IDs and revision for idempotency; return sanitized 400/401/403/404/409/429/503, never raw stack. 202 chat queued + poll updates; no duplicate delivery or stale update. Authorization applies to each route.

| Method | Path | Notes |
|---|---|---|
| GET | /health, /ready | liveness/readiness no secrets |
| POST | /api/chat/message | {client_message_id,text OR action_id,revision}; 202; actor cookie |
| GET | /api/chat/updates | cursor; server revision |
| GET | /api/renter/state | canonical filters, authorized/pending cards |
| POST | /api/renter/filters | patch + revision, area explicit; canonical update |
| GET | /api/renter/properties/:detail_ref | scoped detail; /photos/:photo_ref protected |
| GET/POST | /api/renter/viewings | status / explicit interest+slot+consent+verification |
| POST | /api/renter/otp/challenge, /verify | only real provider; no fake success |
| GET/POST/PATCH | /api/console/inventory | own scoped, draft/review/publish separate |
| GET | /api/console/network, /shares, /leads, /viewings | authorized broker lists; pagination |
| POST | /api/shares/:id/approve, /decline | actor participant, revision CAS |
| POST | /api/console/viewings/:id/action | propose/confirm/complete/cancel; revision |
| POST | /api/console/listing-drafts/:id/action | validate/review/publish; no AI publish |
| GET | /api/notifications, /unread-count | broker scope |
| PATCH | /api/notifications/:id/read, /read-all | broker scope, idempotent |
| GET/POST | /webhook/wa | challenge validation / raw signature, durable enqueue |

Response DTO semantic type, text, cards, actions, filters, message_id, revision; renderer owns controls. Authorized card has opaque detail_ref, public title, area, rent, beds, optional photos via scoped ref; pending card only share_ref, area/beds/rent/relaxed_label, no detail or media. No raw DB dump. Model emits semantic intent and suggested text only; backend constructs actions/cards from approved state. See packages/contracts/src/chat.ts draft. Typed free-text equivalence to choices when unambiguous; stale/revoked actions rejected. Web sync grid, WA summary/list. Contract owner lead, no unilateral edits.

## Next.js transport mapping
Keep exact endpoint paths above. Each method exports a named handler in `apps/api/src/app/<path>/route.ts`; e.g. `src/app/api/chat/message/route.ts`, `src/app/api/renter/properties/[detail_ref]/route.ts`, `src/app/webhook/wa/route.ts`. Health and ready outside /api. Resolve shorthand routes in F02 (notification unread-count/read-all under /api/notifications; console endpoints under /api/console). F02 also freezes explicit agent login/logout, guest session, CSRF, draft CRUD and media paths required by stories. Do not invent undocumented APIs in UI. Route wrappers call typed domain services; backend derives session and tenant, private no-store. Raw WA body read once as bytes before JSON parse for signature. Real HTTP test on both portal rewrites.
