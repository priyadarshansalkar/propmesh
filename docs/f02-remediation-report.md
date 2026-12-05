# PropMesh F02.1 remediation report

## Decision summary

The contract owner approved F02.1 at the contract-design level. The baseline is frozen at `@propmesh/contracts@0.4.0`. It preserves all 41 HTTP method assignments and 22 proposed MongoDB collection names. Approvals and broker notifications remain in the Agent Portal. No proactive WhatsApp templates are introduced. Local ports remain API 3001, renter 5173 and agent 5174.

| Approved decision | Delivered in F02.1 | Verification boundary |
|---|---|---|
| Fixed 30-minute viewing slots | Renter and console inputs use a common UTC half-hour grid. The policy requires a future canonical slot, current revision, current verification and consent, and agreement from both parties for that start. The port requires one atomic conditional confirmation and maps an occupied-slot race to 409. | Tested grid, adjacent slots, off-grid overlap, stale revisions and missing evidence. MongoDB reservation races and HTTP mapping belong to the later repository and handler. |
| Deterministic lead score | Named milestone weights are shared. The policy awards each milestone once, computes value and band, and caps at 100. The projection rejects inconsistent values, bands and duplicate reasons. | Tested repetition, final score, one hot crossing, and invalid DTOs. The port requires a conditional atomic award and recoverable hot-crossing marker. |
| Atomic dual broker approval | The proposal uses immutable request revision and mutable share revision. Only the two broker participants can vote. The second valid vote and status change form one planned update. Restricted reads check approvals, expiry, request, session, generation and live eligibility and consent. | Tested first vote denial, same-broker replay, outsider, stale revision, decline, second vote and subsequent invalidations. Real CAS and cross-document transaction behavior remain to be implemented. |
| Typed Web and WhatsApp responses | Strict text, reply button, selection list, image and property-link variants. Media and links must reference authorized cards. Pending-only output uses server-authored fixed presentation and the unchanged strict six-field card. | All five presentations parse for both channels. Tests reject extra URLs, wrong image refs, oversized WA controls and arbitrary pending copy. Transport adapters still need dispatch-time authorization and provider tests. |
| STOP before AI | Domain gate recognizes exact normalized STOP and UNSUBSCRIBE, and awaits durable invalidation before returning. The contact generation fences prior work, action claims and grants across sessions. Replay and stale outcomes are explicit. | Tested no AI on STOP, persistence failure or collision, exact matching and rejection of stale generation/revision. Runtime delivery must bind the gate, generation and final dispatch claim. |
| Approved shape and scope | No new methods or collection names. The share unique key uses immutable request revision. Storage design adds targeted generation indexes to existing collections. | Verified 41 path/owner assignments, 22 distinct proposed names, unchanged local start ports and seed hashes. |

The implementation is in the [shared contracts](../packages/contracts/src), [API domain policies](../apps/api/src/domain), and [index plan](../scripts/indexes.ts). The [data model](data-model.md) and [API contract](api-contract.md) describe the atomic repository obligations and transport boundaries. No business API handlers, database indexes or seed data were changed.

## Verification

- `npm test` passed **40 tests** across six files. There were 10 agent, 10 renter, 10 API and 10 contract tests, including **12 new remediation tests**. Four contract tests reproduced the original gaps before the implementation.
- `npm run typecheck` passed in all app and contract workspaces.
- Source lint passed for the app workspaces, contracts and index plan. Generated Next.js output was excluded; the two existing PostCSS export warnings remain.
- `node scripts/validate-prework.mjs` passed. It verified all **10 seed checksums**, counts, references and the pending mock projection.
- The route/owner, collection-count and local port checks passed. `git diff --check` passed.

## Environment-related blockers

- Production builds were attempted. Both portals still hit Turbopack socket binding errors. The API compiled, then Next failed to parse TypeScript `--showConfig` output. The [prior investigation](f02-contract-review.md) reproduced empty captured output in this sandbox while direct TypeScript emitted valid JSON.
- Local HTTP and native browser checks are blocked by loopback socket `EPERM`. Runtime auth, concurrency and delivery behavior also require the assigned handlers and repositories.
- The fresh npm advisory check failed with npm registry DNS `EAI_AGAIN`. No dependency changes were made.
- Atlas compatibility remains unverified. The existing audit contains no observed inventory. No Atlas or provider connection was used.

## Approval boundary

The contract and domain policy baseline is approved. [Project status](open-items.md) records the pending runtime checks and their owning stories. Later tasks must implement the atomic repository boundaries and prove race handling against an isolated database. For share finalization, use a transaction with a conditional request-side write fence or leave the share pending. For STOP, fence the final dispatch claim and retain the authoritative opt-out even if cleanup is delayed. A provider submission already accepted for delivery cannot be recalled.

No commit or push was made.
