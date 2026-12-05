# Field-level differences

Observed-to-proposed differences are pending Atlas access. The following are differences and uncertainties on the documented and synthetic sides, without claims about existing records.

| Area | Field-level review for F02 |
|---|---|
| Identity | Define broker tenant, authenticated console principal and receiving sender mapping separately. Treat listing numeric IDs and contact IDs as references, never authorization. |
| Contacts and consent | Freeze verified identity linkage, outbound consent, opt-out timestamp/source and channel scope. A missing consent value should close access or delivery. Keep profile fields away from pending cards and logs. |
| Requests and leads | The draft DTO admits nullable filters, and fixtures show populated filters. Freeze lifecycle defaults, deterministic event dedupe, score bounds and tenant-scoped revision updates. Keep leads as a request projection. |
| Sessions and messages | Decide which store owns the request/session link if both directions persist. Keep summaries and redacted messages bounded and separate ephemeral Redis conversation state from durable records. |
| Shares | Fixtures use approval booleans and allow null session references in historical records. Freeze participant/audit evidence, expiry date, revision and revocation behavior before enabling active sharing. |
| Viewings | Fixtures store a preferred day/time and synthetic verification structure. Freeze canonical slot instant, owner/renter agreement evidence and active slot uniqueness. Keep simulated history outside live decisions. |
| OTP | Digest representation, tenant scope, attempt limits and consumed state need a provider-backed design. Explicitly enforce expiry and single use. |
| Notifications and audit | Specify polymorphic reference typing, tenant key, redaction and retention separately. Portal notifications and audit trails have different audiences and lifecycles. |
| Listings and owner submissions | Document which fields are editable drafts, reviewed facts and published inventory. Add no schema from fixture-only fields without approval. Keep photo bytes in private Blob storage with scoped metadata. |
| Areas and places | Resolve area name normalization and GeoJSON write validation. Do not import unverified customer-derived neighbourhood summaries as canonical facts. |
| AI usage | Session counters serve telemetry. Atomic Redis budget reservation remains the runtime authority. Decide if reporting needs durable aggregates before adding a collection. |
| Later Phase | Tenancy documents, inspections, maintenance and marketplace remain deferred. Record any related Atlas data as evidence for later review and isolate it from UC1–UC3. |
