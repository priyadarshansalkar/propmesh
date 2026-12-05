---
name: architecture-review
description: Review planned or finished PropMesh changes against architecture, data model and product scope. Use before/after boundary, data, tools, webhook or integration changes.
---

# Architecture Review

1. State change in two sentences. Read ARCHITECTURE.md, docs/data-model.md, docs/product-spec.md, docs/api-contract.md. Check all seven principles, layer imports, code-vs-model, role scope, human approval, idempotency.
2. Check new fields, tenant indexes, CAS, retention, transaction or recoverable effects. Check both renderers and stale revisions. Check App Router server/client imports, Route Handler authorization and private cache boundaries.
3. Failure modes Mongo/Redis/OpenAI/Graph/Blob: timeouts, duplicates, partial failure, closed service window, no after-response serverless work. Valid accepted webhook 200; invalid signature reject, retry storage failure. Check Vercel/Atlas limits and environment isolation.
4. Check UC1–3 scope, no later-phase feature. Ask lead for unresolved changes; draft decision row.

Output: Verdict APPROVE | APPROVE WITH CHANGES | REJECT; Blockers (file, fix); Should fix; Decision-log/docs updates. Cite file/principle for each finding. No approval with blocker.
