# PropMesh F02 contract-owner review

## Executive summary

**Freeze recommendation: FAIL. Hold the freeze and keep F03 and implementation branches pending contract-owner approval.** The contract inventory and strict pending-card projection pass. The proposed design still needs enforceable viewing-slot semantics, one atomic lead award per milestone, complete grant predicates, and typed Web and WhatsApp rendering rules. The release evidence also has gaps for production builds, live HTTP, Atlas compatibility, and a fresh dependency audit.

- The proposed MongoDB model has **22 named collections**. It carries forward 14 current or conditional names, adds three F02 names, and retains five marketplace names for Later Phase.
- **41 method definitions** match their recorded App Router files and owners. **Two** are implemented, `GET /health` and `GET /ready`. The remaining **39** are contracts and assignments.
- **28 tests passed**, including five F02 tests. Workspace typecheck, source lint and seed validation passed. Runtime auth, CSRF, OTP, grants and appointment races remain unverified because their handlers and repositories are pending.
- Existing developer changes were left in place. The review added this report only.

## Collection inventory and changes from the previous model

The baseline is the data model at commit `116c1a2` as read with `git show HEAD:docs/data-model.md`, cross-checked against the [pre-F02 audit model](database-audit/07-proposed-data-model.md), the current [decision record](data-model.md), and [index definitions](../scripts/indexes.ts). The [Atlas comparison](database-audit/collection-comparison.json) still records a blocked inventory with unknown counts and classifications. It supplies no observed `housing_agent` collections or indexes. No Atlas rename, absence, field compatibility or reuse claim is supported.

F02 adds `listing_drafts` to separate reviewable UC3 work from published inventory, `conversation_events` to consolidate durable inbox, worker claims and bounded outbox work, and `action_claims` to make expiring, single-use UI action state durable. No documented collection was removed or renamed. Lead state stays embedded in `requests`. The proposed draft collection should own the submitted/reviewable draft, with `requests.interview` limited to intake progress. Managed login and signed sender resolution stay outside broker profile rows. Prior references to `users`, `processed_events` and `viewing_slots` are historical design context, with Atlas equivalence unverified. Fixture and asset manifests do not add collections. Tenancy, inspections and maintenance remain Later Phase without named collection proposals in this model.

The table lists explicit non-default indexes from the current plan. MongoDB's default `_id` index is implicit for ordinary collections. “Unset” means no approved retention window or purge strategy was found in the F02 design. TTL is cleanup and every access decision must enforce its own expiry.

| Collection | Purpose and key fields | Relationships and broker isolation | Indexes | Retention |
|---|---|---|---|---|
| `brokers` | Tenant profile, `_id`, name, languages, office hours | Tenant key referenced by protected records. Managed principals and signed receiving numbers resolve through independent server mappings. | `_id` | Unset. Deactivation and historical references need policy. |
| `listings` | Published inventory, numeric `_id`, broker, sharing, location, rent, beds, availability, quality, private photo refs | Own access by broker. Network eligibility is coarse. Restricted reads require a current grant. Area and draft references are explicit. | `broker_id,status,area,beds,rent`; `share,status,area,beds,rent`; location 2dsphere | Unset. Inactive inventory and photo cleanup need policy. |
| `areas` | Approved KL vocabulary and adjacency, name, aliases, center, nearby | Shared catalog used by listings, places and filters. Broker scope applies to source property access. | Unique name | Unset, catalog lifecycle. |
| `places` | Approved nearby facts, `_id`, name, type, area, location | Shared catalog references canonical area. Does not authorize listing coordinates or distance disclosure. | `area,type`; location 2dsphere | Unset, catalog lifecycle. |
| `contacts` | Broker-scoped customer identity, channel identifiers, verification, personas and consent | Owns identity and opt-out. Requests, sessions and viewings reference contact within tenant. Receiving-sender identity cardinality still needs a decision. | Partial unique `broker_id,identities.wa_id`; `broker_id,identities.web_vids` | Optional `delete_after` after policy approval, with no active TTL in plan. |
| `requests` | One renter or owner need, contact, filters, interview, lead score and revision | Owned by broker. Links contact, sessions and optional listing. Source of lead milestones and score. | `broker_id,contact_id,status`; `broker_id,persona,status,filters.area` | Unset. Preserve state needed for replay and active business records. |
| `sessions` | Channel thread lifecycle, contact, request links, counters, bounded summary and UTC times | Broker-scoped links to contact, requests and message history. Redis holds ephemeral live state. | `broker_id,contact_id,started_at↓` | MongoDB window unset. Redis design uses 2-hour web idle and 24-hour WA state. |
| `messages` | Redacted conversation history, channel and receiver scope, message ID, text, supersession and timestamps | Tenant-scoped using broker, contact and session. Distinct from durable work queue. | Partial unique `broker_id,channel,receiver_scope,channel_msg_id`; `broker_id,session_id,at↓,_id↓`; TTL `delete_after` | TTL at BSON date, duration unset. |
| `share_requests` | Collaboration, both broker IDs, listing/request/session, revision, approvals, status and expiry | Only the two verified participant brokers may see or vote on their side. Current grant constrains renter reads. | Unique `renter_broker_id,request_id,revision,listing_id`; incoming and outgoing participant/status/expiry keys | Synchronous grant expiry, no TTL in plan. Decision history window unset. |
| `viewings` | Appointment, listing/request/contact, broker, verification, slot time, status, revision and idempotency key | Broker-owned record. Listing-wide confirmed invariant deliberately crosses tenant boundaries. | Unique `broker_id,request_id,idempotency_key`; `broker_id,status,slot_at`; unique confirmed `listing_id,slot_at` | Unset. Slot release is a state transition. |
| `audit_log` | Security and business decision trail, broker, actor, action, tool, refs, reason and correlation | Tenant-only queries by scoped request or session. Redacted references and reason codes. | `broker_id,refs.request,at↓`; `broker_id,refs.session,at↓` | Unset. Approve retention and redaction independently of message history. |
| `notifications` | Agent inbox projection, broker, event key, type, entity, created/read times | Recipient broker only, target authorization checked on navigation. | Unique `broker_id,event_key`; `broker_id,read_at,created_at↓,_id↓` | Unset. Read status does not delete records. |
| `seed_deployments` | Environment ledger, dataset, version, environment, checksum, status, counts and applied time | Environment-scoped operations, no broker-facing access. | Unique `dataset,version,environment` | Unset. Preserve audit and recovery evidence. |
| `otp_challenges` | Provider-only challenge, tenant/contact, digest, expiry, attempts and consumed time | Challenge bound to actor/contact, tenant and session before consumption. | Unique `broker_id,challenge_id`; TTL `expiry` | Delete at BSON expiry. Challenge lifetime and attempt limits require a freeze decision. |
| `listing_drafts` | UC3 review lifecycle, tenant, source listing/owner request, editable fields, private photo refs, status/revision and times | Broker owns review and publish, with initiating owner scoped through request. Source listing cannot be reassigned by a client. | `broker_id,status,updated_at↓,_id↓` | Unset. Draft abandonment and orphan media need policy. |
| `conversation_events` | Durable acceptance, tenant/channel/receiver, event key, digest, payload, claim/lease and outbound effect state | Tenant-scoped work and effect identities. Shared scheduler claim index is for a trusted worker. Worker must rebind scope and fence the result. | Unique `broker_id,channel,receiver_scope,event_key`; `state,claim_after` | Unset. Retain dedupe metadata through the 24-hour replay window and unfinished effects through recovery. Purge payload separately when possible. |
| `action_claims` | Opaque action, tenant, actor/session/request, revision, purpose, expiry and result/consumption marker | Exact bound scope and replay state required for access. Redis may be an optimization. | Unique `broker_id,action_ref`; TTL `expires_at` | At expiry. Expiry and completion replay windows need definition. |
| `service_providers` | Deferred directory. Fields TBD. | Authorized provider/tenant model TBD. | TBD | TBD |
| `service_requests` | Deferred intake and triage. Fields TBD. | Request ownership and tenant scope TBD. | TBD | TBD |
| `service_quotes` | Deferred quotes and human approval. Fields TBD. | Request and provider links inferred. Participant access TBD. | TBD | TBD |
| `service_jobs` | Deferred scheduling and completion. Fields TBD. | Approved quote/request linkage inferred. Tenant scope TBD. | TBD | TBD |
| `service_reviews` | Deferred post-service review. Fields TBD. | Completed-job and reviewer linkage inferred. Tenant scope TBD. | TBD | TBD |

## Boundaries, indexes and concurrency

**Conversation ownership.** Keep `contacts` as the authority for identity and consent, `requests` for the need and milestones, `sessions` for thread lifecycle, `messages` for redacted history, `conversation_events` for delivery/replay processing, and `audit_log` for redacted decisions. These purposes are distinct. The design has two unresolved overlaps. First, `requests.session_ids` and `sessions.request_ids` can diverge. Choose a canonical link with a derived inverse unless a read requirement justifies a recoverable projection. Second, provider IDs and text exist in the event and message designs. Store replay identity in the event ledger and derive message history once with a stable event link. Give incoming payload, persisted message and audit reason separate redaction and retention rules. Define ownership for Redis mirrors and lease/cleanup behavior after partial failure.

**Lead dedupe.** Embedded milestones and CAS are suitable. Freeze a server-authored key such as one occurrence of each enumerated milestone per broker and request. Use one conditional update for unseen key, bounded total, band and derived reasons. A new provider or client message ID, repeated text, repeated filter value, and model-suggested actions must not mint a new milestone. The product's nine weights add to 100. `LeadPort.recordEvent` has the milestone enum but the current tests cover message dedupe indexes rather than repeated/concurrent milestone awards. The projection schema accepted value 1 with band `hot` and duplicate reasons in an executable check. Add contract and repository conformance tests for repeat-by-new-ID, parallel award, score/band thresholds and one notification on the first hot crossing.

**Viewing overlap.** The unique partial index stops two confirmed rows with an identical listing and start time. Both 10:00 and 10:10 UTC requests passed validation. Overlapping intervals remain possible because the design lacks an agreed duration, grid and atomic reservation contract. For the hackathon, recommend a lead-approved fixed duration such as 30 minutes and a listing-wide grid aligned to that duration. Use half-open intervals and reject off-grid input on both renter and agent paths. Persist the canonical UTC slot start, validate current renter and owner/keyholder agreement at the same revision, and perform a single conditional confirmation on the viewing document under the existing partial unique index. Map a duplicate-key race to 409. Document who can release or re-propose the slot. Test simultaneous confirmation for the same slot across broker scopes, off-grid starts, and adjacent slots. This approach uses the existing viewing collection. If variable duration is approved, use a serialized calendar reservation or atomic bucket claims. A range check followed by an independent write is insufficient.

**Other index decisions.** Confirm whether one WA identity is shared across receiving numbers for a broker, or the contact index must include receiving scope. Define whether participant votes have a stable proposal revision separate from the mutable share CAS version. Define browser session lookups and event claim leases before relying on these access paths. Apply index plans only after observed inventory, duplicate checks and query-plan review on an isolated environment.

## API inventory and implementation status

Paths are relative to `apps/api/src/app`. The registry, assignment owner and exact file were checked for every method. Implementation status is based on source file and exported method.

| # | Method and contract key | Owner | Handler | Status |
|---:|---|---|---|---|
| 1 | `GET health` | B01 | `health/route.ts` | Implemented (F01) |
| 2 | `GET ready` | B01 | `ready/route.ts` | Implemented (F01) |
| 3 | `POST guestSession` | B01 | `api/auth/guest/session/route.ts` | Defined only |
| 4 | `GET consoleCsrf` | B01 | `api/auth/console/csrf/route.ts` | Defined only |
| 5 | `POST consoleLogin` | B01 | `api/auth/console/login/route.ts` | Defined only |
| 6 | `POST consoleLogout` | B01 | `api/auth/console/logout/route.ts` | Defined only |
| 7 | `POST chatMessage` | B04 | `api/chat/message/route.ts` | Defined only |
| 8 | `GET chatUpdates` | B04 | `api/chat/updates/route.ts` | Defined only |
| 9 | `GET renterState` | B02 | `api/renter/state/route.ts` | Defined only |
| 10 | `POST renterFilters` | B02 | `api/renter/filters/route.ts` | Defined only |
| 11 | `GET renterDetail` | B02 | `api/renter/properties/[detail_ref]/route.ts` | Defined only |
| 12 | `GET renterPhoto` | B02 | `api/renter/properties/[detail_ref]/photos/[photo_ref]/route.ts` | Defined only |
| 13 | `GET renterViewings` | B05 | `api/renter/viewings/route.ts` | Defined only |
| 14 | `POST renterViewingCreate` | B05 | `api/renter/viewings/route.ts` | Defined only |
| 15 | `POST otpChallenge` | B05 | `api/renter/otp/challenge/route.ts` | Defined only |
| 16 | `POST otpVerify` | B05 | `api/renter/otp/verify/route.ts` | Defined only |
| 17 | `GET inventory` | B06 | `api/console/inventory/route.ts` | Defined only |
| 18 | `POST inventoryCreate` | B06 | `api/console/inventory/route.ts` | Defined only |
| 19 | `PATCH inventoryUpdate` | B06 | `api/console/inventory/route.ts` | Defined only |
| 20 | `GET inventoryPhoto` | B06 | `api/console/inventory/[detail_ref]/photos/[photo_ref]/route.ts` | Defined only |
| 21 | `GET network` | B03 | `api/console/network/route.ts` | Defined only |
| 22 | `GET shares` | B03 | `api/console/shares/route.ts` | Defined only |
| 23 | `POST shareApprove` | B03 | `api/shares/[id]/approve/route.ts` | Defined only |
| 24 | `POST shareDecline` | B03 | `api/shares/[id]/decline/route.ts` | Defined only |
| 25 | `GET leads` | B05 | `api/console/leads/route.ts` | Defined only |
| 26 | `GET consoleViewings` | B05 | `api/console/viewings/route.ts` | Defined only |
| 27 | `POST consoleViewingAction` | B05 | `api/console/viewings/[id]/action/route.ts` | Defined only |
| 28 | `GET drafts` | B06 | `api/console/listing-drafts/route.ts` | Defined only |
| 29 | `POST draftCreate` | B06 | `api/console/listing-drafts/route.ts` | Defined only |
| 30 | `GET draftGet` | B06 | `api/console/listing-drafts/[id]/route.ts` | Defined only |
| 31 | `PATCH draftPatch` | B06 | `api/console/listing-drafts/[id]/route.ts` | Defined only |
| 32 | `POST draftAction` | B06 | `api/console/listing-drafts/[id]/action/route.ts` | Defined only |
| 33 | `POST draftUpload` | B06 | `api/console/listing-drafts/[id]/photos/route.ts` | Defined only |
| 34 | `GET draftPhoto` | B06 | `api/console/listing-drafts/[id]/photos/[photo_ref]/route.ts` | Defined only |
| 35 | `GET dashboard` | B08 | `api/console/dashboard/route.ts` | Defined only |
| 36 | `GET notifications` | B08 | `api/notifications/route.ts` | Defined only |
| 37 | `GET unreadCount` | B08 | `api/notifications/unread-count/route.ts` | Defined only |
| 38 | `PATCH notificationRead` | B08 | `api/notifications/[id]/read/route.ts` | Defined only |
| 39 | `PATCH notificationsReadAll` | B08 | `api/notifications/read-all/route.ts` | Defined only |
| 40 | `GET waChallenge` | B07 | `webhook/wa/route.ts` | Defined only |
| 41 | `POST waReceive` | B07 | `webhook/wa/route.ts` | Defined only |

## Security and workflow findings

| Boundary | Contract evidence | Finding and required decision |
|---|---|---|
| Authentication and tenant isolation | The [route registry](../packages/contracts/src/routes.ts) marks guest, broker, preauth and provider access. Identity ports derive broker scope from cookies or verified receiving sender configuration. Strict vote payloads reject an actor field. | Select managed ticket issuer and verification, audience, replay binding, principal membership and revocation semantics. Select browser session storage and rotation. Tenant-prefixed indexes support access paths. Every resource lookup and mutation still needs tenant and actor authorization. |
| CSRF and errors | All ordinary browser mutations are marked CSRF-protected. Guest POST bootstrap requires trusted Origin and JSON. Console bootstrap provides a preauth binding. Generic 404 and private no-store are documented. | Freeze preauth token/cookie lifetime and trusted initiation of the console CSRF GET before it rotates authenticated state. Verify cross-origin bootstrap and login fixation, double-submit/cookie forwarding, direct API checks and cache headers when handlers exist. |
| OTP, consent and media | E.164 and code shape validation, real-provider-only state, TTL index and authorized WebP DTOs exist. OTP port carries guest scope. | Freeze atomic per-challenge attempt and single-use semantics, digest storage, recipient/rate scope and same-session binding. Verification and consent are distinct predicates. Apply the live grant again to photo bytes at delivery, including authorized WA media; use a protected service path rather than a public Blob URL. |
| Dual broker approvals | The decision record requires two independent current votes, listing eligibility, revision, expiry and participants. Broker-only approve/decline contracts exist, and the ordinary transition table excludes direct `pending → approved`. | Specify the separate guarded finalization transition, distinct participant enforcement, atomic vote/finalization, and how both votes bind to one immutable request/listing revision while write CAS advances. Carry a request/subject binding in grant lookup so two requests in one session cannot share a grant accidentally. Gate detail, media, links and work queued before revocation. A scoped DTO and a boolean port alone cannot prove authorization. |
| Pending projection and text | Direct assertions confirmed that the projector emits exactly `kind`, `share_ref`, `area`, `beds`, `rent`, `relaxed_label` and rejects extra fields. This is a **schema-level pass**. | `ChatResponse.text` and action labels remain arbitrary bounded strings independently of cards. Pending-only context needs approved server-authored copy/actions and tests proving private data stays out of adjacent text, buttons and lists. Pass only authorized scoped projections to the model and renderers. |
| Action replay and stale output | Action claims bind actor/session/request/revision/purpose/expiry. Polling carries revision and the worker publication port receives a lease token. | `ActionPort.consume` cannot return the prior completed outcome advertised in the API contract. Freeze atomic claim/result/retry semantics, explicit current-request checks and a stale fence on both publication and external dispatch. Test duplicate payload mismatch, expired grants, filter change and lease replacement. |
| STOP, language, abuse and budget | Security policy requires STOP before classifier/quota, immediate opt-out, revocation and delivery suppression. Event port models `opt_out` and consent port exposes `recordOptOut`. | The port boundary does not require immediate durable STOP plus suppression or invalidate a leased send. Specify receive-time ordering and an atomic or fail-closed recovery design. Check opt-out, consent, receiving sender and 24-hour window again just before send. D24/D25, redaction, prompt boundaries and rate/budget checks remain required runtime tests. |
| Webhook and media bounds | External webhook accepts bounded raw bytes, with signature-before-parse and durable acceptance specified. Upload records one file/revision and sets an 8 MiB file bound. | Add the normalized inbound provider DTO, including authorized media ingestion for UC3. Implement max bytes before buffering, signature and receiver checks, bounded provider batches, no arbitrary URLs, and strict WebP validation. Ensure the documented 16 KiB JSON limit is enforced before JSON parsing. |
| Draft and review workflow | Draft state vocabulary covers submission, revision, approval and publish. Availability writes and draft fact edits route separately. | Align allowed patch/upload states with transitions. Include expected revision and explicit publish authorization in repository operations, with idempotent publication recovery. Keep model extraction, owner submission and broker approval distinct. |
| Portal workflows | Approval and notification routes are broker-only. The product and [channel policy](whatsapp.md) keep broker approvals and notifications in the Agent Portal. | **Scope passes.** Proactive templates, broker WhatsApp notifications, personal-number registration, and out-of-window sends are outside the hackathon. Runtime permission enforcement awaits handlers. |

The reviewed diff and new contract files contain no hardcoded private keys or credentials. This was a source review, not a production bundle or secret-store audit. Runtime checks for role/IDOR, query allowlists, injection, CSRF/cookies/CSP, private media, real OTP, webhook signatures, audit retention and fixture isolation remain pending.

### Web and WhatsApp responses

| Format | Current evidence | Freeze assessment |
|---|---|---|
| Plain text | `ChatResponse.type` includes text and bounded text is required. | Representable. Define safe copy and channel limits. |
| Reply buttons | Generic actions have an opaque ID, label and intent kind. | Partial. No typed reply-button variant or provider title/count enforcement. |
| Selection lists | Generic choice/actions can convey options and `whatsapp.md` describes lists. | Partial. No typed list sections or bounded row/title/description schema. |
| Images | Authorized cards have photo refs and HTTP photo routes use authorized bytes. | Partial. No typed WA authorized media output or dispatch-time permission evidence. |
| Authorized property links | Authorized cards have detail refs and navigation actions. | Partial. No typed route-bound link representation or WA-to-Web identity/resolution flow. A chat string or action ID must not serve as an unrestricted URL or bearer grant. |

Recommend a strict semantic response with explicit text, choices and authorized property/media references, plus a bounded renderer DTO for WA list, reply-button and media selection. Resolve links on the server and require authorization again at open or send time. Test plain fallback, provider-sized formats, denied media and a revoked or unauthenticated deep link. The Web and WA channels should share the same permission predicates.

## Verification, build investigation and dependency audit

| Check | Actual result |
|---|---|
| `npm test` | PASS. 10 agent, 3 API, 10 renter, and 5 contract tests. |
| Workspace `npm run typecheck` | PASS as invoked, including app route type generation and contract workspace. The build-specific subprocess failure below was reproduced separately. |
| Lint | PASS for workspace source with generated `.next` and `next-env.d.ts` excluded, with two existing PostCSS warnings. Direct ESLint on contract sources and the index plan passed. |
| Seed | PASS. `node scripts/validate-prework.mjs` checked all ten payload hashes, counts, references, scope and pending mock projection. |
| Registry and assignment check | PASS. Loaded the registry, checked each of 41 owner/method/file combinations and found two exported handlers. Direct strict-schema probes confirmed the pending projection and reproduced the lead/slot gaps above. |
| Ports and rewrites | PASS for configuration. Renter 5173, agent 5174, API 3001 for dev and start. Loading each portal's Next.js config in fresh processes gave the local 3001 route and the supplied hosted HTTPS override. Mongo/Redis services and cloud targets were outside this check. |
| Probe responses | Direct compiled API handlers gave 200 for health and 503 for readiness with MongoDB configuration removed. No live socket was used. |
| Portals' production builds | BLOCKED. Both Turbopack CSS builds failed while binding an internal port with `EPERM`. A direct test bind on loopback also returned `EPERM`. |
| API production build | BLOCKED. The API compiled, then Next 16.5.0 failed parsing TypeScript 5.9.3's `--showConfig` output. Direct CLI invocation produced 1,956 bytes of JSON. Next's exact `getTypeScriptConfigurationCli` path reproduced zero stdout bytes with status 0 and an unexpected end of JSON. A parallel Node `spawnSync` probe of the same CLI recorded `EPERM` with zero captured bytes across working directories and CLI entry points. The evidence points to subprocess capture in this session, rather than malformed project JSON. Confirm on the host with the same pins before changing the compiler or its configuration. |
| Live HTTP and native Playwright | BLOCKED. Loopback binding was denied and the repo has no F02 browser suite. HTTP auth/cookie/rewrites and concurrency cannot be inferred from direct DTO or handler checks. |
| Dependency audit | BLOCKED for new advisories. Both `npm audit` and `npm audit --omit=dev` failed with registry DNS `EAI_AGAIN`. The installed tree has `concurrently@9.2.5`, `shell-quote@1.12.0`, and `zod@4.6.7`; those resolve the previously reported affected ranges. No forced fix or package change was applied. |

The reported historical advisories were checked against their patched ranges. [Shell quote escaping](https://github.com/advisories/GHSA-w7jw-789q-3m8p) · [Shell quote parsing](https://github.com/advisories/GHSA-395f-4hp3-45gv) · [Zod collection validation](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)

Escalated build and audit requests were rejected by this session's approval policy before execution. For release evidence, rerun on a host with local process/socket permissions and npm registry access. Obtain separate read-only Atlas evidence before approving a rollout against `housing_agent`.

## Acceptance and freeze decision

PASS denotes evidence for the stated scope. FAIL denotes a contract gap demonstrated by review. BLOCKED denotes missing evidence or an unavailable environment.

| # | Acceptance criterion | Result | Evidence or blocker |
|---:|---|---|---|
| 1 | Complete collection inventory | PASS | All 22 names enumerated, including three F02 additions. |
| 2 | Prior-model and Atlas comparison | BLOCKED | Git baseline compared. Atlas reports contain no observations. |
| 3 | Explain addition/removal/rename/consolidation | PASS | Three additions, inbox/outbox consolidation and unchanged legacy names documented. |
| 4 | Fields, relationships, indexes, retention and isolation per collection | FAIL | Inventory identifies unset retention and incomplete identity/tenant decisions. |
| 5 | Distinct conversation responsibilities | FAIL | Purposes are distinct, but canonical request/session linkage and event/message retention responsibilities remain open. |
| 6 | Replay-safe lead scoring | FAIL | CAS strategy is sound in principle. Per-request once-only award and coherent projection are unverified and need explicit rules/tests. |
| 7 | Prevent overlapping confirmed viewings | FAIL | Identical-start uniqueness only. Canonical fixed-duration slots and atomic confirmation are required. |
| 8 | Dual approvals before details/images | FAIL | Policy calls for both. The atomic finalized grant, request binding, and revocation enforcement remain underspecified. |
| 9 | Six strict pending fields | PASS | Projector and schema verified. Adjacent text/output leakage is tracked separately. |
| 10 | Verify all 41 method assignments and implementation status | PASS | All matched. Two implemented and 39 defined only. |
| 11 | Auth, CSRF, OTP, tenant isolation, actions, stale output and STOP | FAIL | Required design boundaries exist with specific unresolved semantics above. Live enforcement is blocked. |
| 12 | Web and WA rendering coverage | FAIL | Plain text present. Interactive, media and authorized link renderer contracts incomplete. |
| 13 | Portal-only approvals and notifications, no proactive templates | PASS | Contract access and product scope align. |
| 14 | Latest ports and rewrite targets | PASS | Config checked for local and hosted targets. Live proxy remains blocked. |
| 15 | Next.js build investigation | BLOCKED | Portal bind and API subprocess capture failure reproduced. Host build result pending. |
| 16 | npm advisory review without forced fix | BLOCKED | Historical versions verified. Fresh registry audit unavailable. |
| 17 | Applicable F02 tests, typechecks, lint and seed checks | PASS | Recorded above, with live HTTP and browser verification separately blocked. |

F02 task acceptance currently has **passing contract tests**, **a present but insufficient index strategy** for overlapping appointments, **a documented but unapproved decision record**, and **no private keys found in the reviewed changes**. Build, runtime and fresh advisory evidence do not support a release claim.

**Unresolved decisions for approval:** Choose fixed slot duration/grid and single-document reservation semantics. Freeze atomic once-only lead milestones. Define participant/revision/request-bound grant finalization and revocation. Complete delivery and rendering contracts, including STOP, action replay and authorized media/links. Set retention, session/identity ownership and credential-provider boundaries. Then require regression coverage and rerun production build, live HTTP and dependency audit in an environment with the necessary access. Approve the contract freeze explicitly before implementation branches or F03. No shared contracts, database indexes, fixtures or handlers were changed by this review.
