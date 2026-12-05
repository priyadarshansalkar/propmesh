# Reconciliation and source provenance
Sources inspected: uploaded five skills; archived secure UC1 prework (26 listings, 8 areas, 32 places, 2 brokers, 52 image slots, 22 tickets); original process-flow summary and team master v2.1. User decisions after runbook: MagicPath Builder considered for lead, frontend collaborators own accounts/free quota subject to actual access, native Playwright WSL Chromium no extra container. No claims of actual cloud readiness. References remain archived; don't let older instructions override active docs.

| Original skill assumption | Current decision |
|---|---|
| Original Next.js assumption; v2.2 used different frameworks | v3.0 uses three Next.js App Router apps; domain layers retained, `.next` ignored |
| users.waId, processed_events, viewing_slots | contacts.identities.wa_id, scoped dedupe, viewings CAS/idempotency; optional slot collection only after review |
| housing_agent_test, Vitest everywhere | propmesh_test isolated; Vitest all apps, real HTTP integration, Playwright root |
| webhook always 200 | invalid signature reject; valid durable accepted or duplicate 200; retryable storage failure 5xx |
| simulator + Graph templates | WA simulator, session-only ≤24h, no templates, portal broker alerts |
| single-doc update always | CAS plus transactional/recoverable effects; standalone local Mongo caveat |
| grep secret pattern broad | targeted scan + staged/untracked + ignore checks; placeholders allowed; never print secret values |

Dataset decision: keep all 26 original listing IDs and attributes except isolate intentional listing #95 prompt injection in security fixture, restore benign summary in canonical data. Add six synthetic landed listings (not reclassify apartments), third broker, 12 renter requests, 8 viewings, 6 collaborations, notifications. Preserve TTDI empty scenario and Sri Hartamas; retain original eight areas rather than silently replacing with later suggested areas. Existing exact/relax cases must be re-run against new listings; use baseline suite restricted to original IDs where needed; new homes have high rents/explicit type. Seed is 26 apartment +6 landed (not prior 20/12 target). Fictional coordinates/places not verified actual boundary or real distances; enforce scope in implementation and check synthetic KL positions. No generated images: 64 planned slots, priority 14, offline placeholders only in UI, no public image URLs. Real assets require approved cost cap and new immutable seed manifest/version; do not regenerate per environment.

Proposed new lead score, response DTOs, extra collections, task IDs and exact endpoint shapes require lead freeze in Phase 0; previous PDFs remain historical reference; the single v3.0 execution PDF supersedes them. No actual app/scaffold dependencies, cloud operations, live prompts or E2E run by packaging. Node validator checks structural consistency only. Full source materials in reference archives.

## v3.0 framework decision (5 Dec 2026)
Latest user instruction replaces prior framework choice. Keep separate Next.js renter/agent/API deployments, existing ports and six Vercel projects. Replace API controllers with Route Handlers and use Vitest/HTTP integration. Preserve all seed bytes, 35 existing story IDs, prompt/eval semantics and security boundaries. The older v2.1 PDF set and original reference archives are historical, not active instructions. The v3.0 PDF is the sole current runbook.
