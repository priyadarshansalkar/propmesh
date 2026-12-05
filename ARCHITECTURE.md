# Architecture — principles and decision log
Web renter :5173 and agent :5174 (Next.js App Router) -> same-origin `/api` rewrites -> Next.js API :3001 (Node.js Route Handlers); signed Meta webhook -> normalized inbound; gateway -> conversations/state -> domain policies and scoped tools -> MongoDB/Redis/media -> semantic response -> web/WA renderer. One engine, not one prompt per client. Three independent Next.js apps, no separate Express server. Node24 npm workspaces; contracts, design-tokens, UI shared. Vercel 3 projects each DEV/dev and DEMO/master. Local Mongo8/Redis7/REST via Podman only; Playwright native WSL.

## Principles
1. Code decides security, matching, state transitions, effects. Model reads/classifies/extracts/explains only.
2. Thin Route Handlers/adapters/tools, strict schema and mapper; domain functions depend on repository ports and Clock, no Mongo/Graph/OpenAI/env imports. Infrastructure implements ports. `apps/api/src/app/**/route.ts` contains HTTP adapters; `apps/api/src/{domain,application,infrastructure,channels,ai,security}` remains framework-independent where possible. Server-only imports and explicit Node.js runtime at API routes.
3. Environment-scoped state and tenant-scoped repository; session/grant/revision and consent checked each time. Pending partner DTO coarse only.
4. Idempotent transitions; compare-and-set revision, unique keys, durable events/outbox, replay-safe notification/audit. Multi-document consistency via transaction where configured or explicit recoverable idempotent workflow; standalone Mongo cannot do transactions.
5. Human approval for shares, appointment, publication, prices and disputes; no automatic cancellation or fictitious booking.
6. No work after response in serverless without durable scheduler. WA signed valid event acknowledged 200 only after durable enqueue or known duplicate; failed persistence retryable 5xx; invalid signature rejected. 2s quiet/8s cap, fencing suppresses stale reversible outputs and effects. If durable WA worker not ready use labelled simulator; no false delivery.
7. Portable design and tests; dependency and quota checks early, no security waiver.

## Decision log
| Decision | Rationale | Trade-off |
|---|---|---|
| Three Next.js apps (two UI + API) | parallel work and common domain | proxy/cookie checks |
| UC1–UC3 only | connected demo | UC4–6/services deferred |
| WA inbound sessions, broker portal notifications | no approval dependency | no proactive out-of-window WA |
| Canonical seed version | deterministic parity | generate assets separately |
| Existing numeric listing IDs | retain old scenario references | no new ID format |
| Request-level lead score | multiple needs per contact | derive display from events |
| Native Playwright | simpler WSL | CI container optional later |
| MagicPath shared projects | independent frontend work | quota/access verify; export fallback |
| CSS motion only | low overhead | optional polish |
