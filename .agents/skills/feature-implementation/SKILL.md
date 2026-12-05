---
name: feature-implementation
description: Implement assigned PropMesh task using strict TypeScript, Zod, domain-first, thin tools, tests first and isolated file ownership.
---

# Feature Implementation

Read assigned task, docs/build-plan.md, docs/product-spec.md, docs/open-items.md, nearest AGENTS.md; verify current official library docs when needed. Architecture review for boundary/data changes.
- TS strict no any; Zod source of truth, infer types and DTO mappers; domain in apps/api/src/domain with ports/Clock, no DB/Graph/OpenAI/env imports. Thin Next.js Route Handlers/tools validate-authorize-call-map. Central env validation and cached Mongo client. Scoped indexed queries, CAS + durable idempotent audit/effects; typed expected failures. UTC/MYT display.
- Next.js App Router UI apps separate; sanitized mock adapters, bottom chat sync, CSS motion optional. Shared contracts/tokens/lockfile lead-owned. No template, no personal broker WA notifications, no future features.
Loop: failing test -> smallest change -> typecheck/test/build -> relevant mock simulator and native Playwright -> security review -> docs -> reviewed commit on assigned feature branch only. Report exact test results and blockers; no push/deploy without approval.

Follow docs/nextjs-foundation.md; app routes are thin, no UI Server Action business mutations, server-only data/provider imports and explicit private no-store.
