# Recommendations before F02

**Architecture review remains pending live evidence.** The documented model can be reviewed now. Atlas reuse, equivalence, renames and migration decisions need the observed inventory, known indexes and verified tenancy and lifecycle behavior.

1. Use a short-lived, database-scoped read-only Atlas identity and authorized network path. Complete the inventory and review redacted output before sharing it. Record missing permissions as unknown evidence.
2. Freeze source-of-truth decisions for managed broker login/sender mapping, request-based lead score, durable inbox/outbox, opaque action claims and UC3 drafts. Avoid introducing parallel lead or viewing-slot stores until a concrete lifecycle or concurrency need is documented.
3. Define tenant ownership and tenant-first access paths for protected records. Cross-broker shares need explicit participant access with two independent approvals on the same current revision. Run cross-tenant and stale-grant tests before reuse.
4. Keep contact identity and consent together where their lifecycle is shared. Keep high-volume or separately retained messages, audit events and outbox records independent. Embed bounded display or state projections only where their ownership and update consistency are explicit.
5. Specify BSON types, permitted nulls, stage-dependent requiredness, retention, and idempotency before proposing index or validator changes. Verify that OTP, consent, share expiry and booking decisions enforce policy at read or mutation time regardless of TTL.
6. Review any legacy private photos, raw messages, contact credentials, opt-out state and duplicate tenant keys as potential risks. None is an observed Atlas finding yet. Use private media references, redacted DTOs and provider verification under the v3.0 security contract. Keep Later Phase data out of current runtime collections and fixtures.

Lead approval of the observed comparison should precede any change to `docs/data-model.md`, shared contracts or Atlas. The audit makes no changes to these assets.
