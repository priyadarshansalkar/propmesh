# Shared API contract — frozen v0.4.0

The [route registry](../packages/contracts/src/routes.ts) is the exact HTTP map. [Handler ownership](route-ownership.md) assigns every method to an App Router file. The contract owner approved F02 and F02.1 at the design level. The frozen `@propmesh/contracts@0.4.0` baseline preserves 41 HTTP method assignments and 22 proposed MongoDB collections. Runtime verification is tracked by the implementation stories in [project status](open-items.md).

## Shared package exports

| Import | Contents |
|---|---|
| `@propmesh/contracts/chat` | Chat input/output, filters, actions, strict cards and explicit pending projection |
| `@propmesh/contracts/common` | Opaque references, revisions, paging, instants and common errors |
| `@propmesh/contracts/dtos` | Explicit route boundary projections and mutation schemas |
| `@propmesh/contracts/routes` | Exact method, path, owner, actor, CSRF and wire schemas |
| `@propmesh/contracts/transitions` | Declared state vocabulary and allowed edges, subject to documented guards |
| `@propmesh/contracts/lead` | Milestone vocabulary, weights and deterministic score projection |
| `@propmesh/contracts/ports` | Type-only domain interfaces for API implementations |

## Binding and response rules

- Validate path params, decode query fields once, reject duplicate or unknown query keys, and parse strict input and output at each boundary. Path `[id]` represents an opaque resource reference. Scope and authorize its resolution server-side. Page queries allow an opaque cursor and a limit from 1–50. Sign or resolve cursors with tenant, actor, route and ordering bound.
- Default success is 200. Chat acceptance is 202. Creation routes marked 201 return the created projection. Readiness gives 503 with its dedicated status schema if unavailable. JSON errors use `ApiError` with a generic correlation ID. Use 400 malformed, 401 absent session, 403 origin/CSRF, 404 inaccessible resource, 409 stale or conflicting mutation, 413 oversized, 415 media type, 429 limited, and 503 unavailable. Return a current revision on conflict only after actor and resource authorization.
- Personal responses and private photos use `Cache-Control: private, no-store`. Only the API serves protected media. Photo responses are authorized WebP bytes with validated content type, no public URL, safe rendering and generic 404. Multipart upload accepts one file and one revision field, normalized to bytes and a number before schema validation. Bound the envelope as well as the 8 MiB file. Check MIME, magic bytes and decoding, then re-encode and strip metadata.
- Guest and console session cookies are separately named, host-only, HttpOnly and SameSite, and Secure under HTTPS. The guest bootstrap requires an exact trusted Origin plus JSON content check before issuing cookies and a CSRF token. Console CSRF bootstrap binds the token to a short-lived preauth cookie, or rotates it for an authenticated console session. Console login validates a single-use managed provider login ticket server-side and maps its subject to an authorized broker through server configuration. Rotate session and CSRF token after login. Logout revokes the session. No client-supplied actor IDs or body-derived tenant identity.
- All other browser mutations require exact Origin and session-bound CSRF token in `X-CSRF-Token`, including console login with its preauth cookie. Apply checks to direct API requests as well as rewrites. Auth bootstrap responses and token-bearing responses are private and no-store. Enforce login attempt limits and trusted IP resolution in the gateway.
- Chat accepts exactly one of text or opaque action ID, with a client message ID and revision. Bind actions to actor, session, request, revision, purpose and expiry. Consume atomically or replay the same completed result. Do not reapply effects on a duplicated message. Poll responses use the typed Web presentation envelope, monotonic conversation revision and an opaque cursor. Discard superseded output. Entity revisions used for shares, viewings and drafts are separate from conversation revision.
- Pending renter cards expose only `kind`, `share_ref`, `area`, `beds`, `rent`, and `relaxed_label`. Build them via explicit field projection. Eligible partner network browse is also coarse. Resolve exact detail and photos independently through current visibility, consent and grant checks as applicable.
- Inventory creation is a legacy route alias for draft creation. Edits to published facts open a draft scoped to the source listing via opaque `listing_ref`. The inventory PATCH changes availability only. Draft mutations and upload are revision checked. Publish requires a complete approved revision and an authorized broker.
- Viewing creation requires explicit interest, consent and an idempotency key. A guest without verification remains pending. Console actions require a current revision and are recoverably idempotent using the scoped viewing reference, action and expected revision.
- The Meta GET challenge validates its token and returns plain challenge text. The POST consumes bounded raw bytes, authenticates the raw signature before parsing, validates the receiving number and normalizes supported events in the API. Acknowledge valid events only after durable acceptance or a known duplicate. Return a retryable 5xx on persistence failure. No live WhatsApp processing without a durable worker.

Both portals send relative `/api` requests directly to the handlers in the same Next.js app. Health, readiness, and the signed Meta webhook remain server routes.

## F02.1 presentation and concurrency

The Web poll response uses `ChatResponse`. The WA worker uses `WhatsAppResponse`. Each strict envelope carries message ID, revision, filters, cards and one discriminated `presentation`: text, reply buttons, selection list, image, property link or fixed pending review. WA allows up to three reply buttons with titles up to 20 characters and up to ten list rows with titles up to 24 and optional descriptions up to 72. Action IDs are scoped claims. Provider-specific encoding, safe fallback and output validation happen after authorization. A pending review envelope accepts only pending cards and has no free text, actions or media. Mixed results are split into separate authorized and pending envelopes. The renderer supplies fixed pending copy.

Image and link presentations require references from an authorized card in the same envelope. An image must also have a photo ref on that exact card. They carry no URL. Web resolves a same-origin route and enforces authorization again on open. WA resolves the protected resource through the adapter and gates any image upload or link on current authorization, identity, consent and the outbound window. No public Blob URL, raw bearer grant or generated free-text property URL.

Viewing create and propose use 30-minute UTC grid starts. Confirmation with stale revision, missing current evidence or an occupied listing slot returns 409 to an authorized actor. Unauthorized or unrelated resource references remain generic 404. Share mutations keep their existing expected `revision` body and expose separate `request_revision` in the response. Two independent votes tied to that immutable request revision are required before detail, media or link access. Approval actions and notifications remain in the Agent Portal.

STOP is processed before AI, including before durable ordinary work is queued. Persist opt-out and advance the fence before acknowledging; suppress old work and action claims across sessions and re-engagement. The action consumer distinguishes in-progress, completed replay and stale results. Workers must fence publication and recheck before final dispatch. WA remains inbound-session-only with no proactive templates.

The 41 method assignments describe the frozen design. The implemented routes share port 3000 locally and one project origin on Vercel. See the [deployment guide](deployment.md).
