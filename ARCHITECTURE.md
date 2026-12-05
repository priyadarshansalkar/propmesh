# Architecture — principles and decision log
The repository root is one Next.js application. The renter portal at `/` and agent portal at `/agent` call Node.js Route Handlers at the same origin under `/api`. The Meta webhook is `/webhook/wa`. The app runs locally on port 3000 and builds into the root `.next` directory. One Vercel project serves all routes. Node 24 npm workspaces still provide shared contracts, design tokens, and UI. Local Compose runs MongoDB.

## Principles
1. Code decides security, matching, state transitions, effects. Model reads/classifies/extracts/explains only.
2. Thin Route Handlers/adapters/tools, strict schema and mapper; domain functions depend on repository ports and Clock, no Mongo/Graph/OpenAI/env imports. Infrastructure implements ports. `src/app/**/route.ts` contains HTTP adapters; domain, infrastructure, channels, AI, and security code live under `src/`. Server-only imports and explicit Node.js runtime at API routes.
3. Environment-scoped state and tenant-scoped repository; session/grant/revision and consent checked each time. Pending partner DTO coarse only.
4. Idempotent transitions; compare-and-set revision, unique keys, durable events/outbox, replay-safe notification/audit. Multi-document consistency via transaction where configured or explicit recoverable idempotent workflow; standalone Mongo cannot do transactions.
5. Human approval for shares, appointment, publication, prices and disputes; no automatic cancellation or fictitious booking.
6. No work after response in serverless without durable scheduler. WA signed valid event acknowledged 200 only after durable enqueue or known duplicate; failed persistence retryable 5xx; invalid signature rejected. 2s quiet/8s cap, fencing suppresses stale reversible outputs and effects. If durable WA worker not ready use labelled simulator; no false delivery.
7. Portable design and tests; dependency and quota checks early, no security waiver.

## Decision log
| Decision | Rationale | Trade-off |
|---|---|---|
| One Next.js app with separate renter and agent routes | one deployment and same-origin API | both portals and the API release together |
| UC1–UC3 only | connected demo | UC4–6/services deferred |
| WA inbound sessions, broker portal notifications | no approval dependency | no proactive out-of-window WA |
| Canonical seed version | deterministic parity | generate assets separately |
| Existing numeric listing IDs | retain old scenario references | no new ID format |
| Request-level lead score | multiple needs per contact | derive display from events |
| Native Playwright | simpler WSL | CI container optional later |
| MagicPath shared projects | independent frontend work | quota/access verify; export fallback |
| CSS motion only | low overhead | optional polish |
