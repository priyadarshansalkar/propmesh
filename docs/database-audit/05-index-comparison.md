# Index comparison

Atlas index inventory is unavailable. The following records the current design targets and questions for comparison. Differences and missing-index counts are pending.

| Collection | Documented index targets | Review before freezing |
|---|---|---|
| brokers | Unique `_id` | Verify deployment identity mapping separately. |
| listings | `broker_id,status,area,beds,rent`; `share,status,area,beds,rent`; `location` 2dsphere | Test real filters and visibility predicates, including available date and stable sort. Geospatial indexes never grant access. |
| areas | Unique `name` | Decide collation and alias normalization. |
| places | Unique `_id`; `area,type`; `location` 2dsphere | Verify area and geospatial query patterns. |
| contacts | Partial unique `broker_id,identities.wa_id`; `broker_id,identities.web_vids`; retention TTL only if approved | Confirm receiving-sender scope and partial predicate for valid identities. Confirm multikey semantics for web identifiers. |
| requests | `broker_id,contact_id,status`; `broker_id,persona,status,filters.area` | Align with inbox sort and revision checks. |
| sessions | `broker_id,contact_id,started_at` | Define sort direction and retained history intent. |
| messages | Scoped unique `channel_msg_id`; `session_id,at`; TTL `delete_after` | Define full dedupe tuple and tenant-prefixed history access. Use BSON date for TTL. |
| share_requests | Unique `renter_broker_id,request_id,revision,listing_id`; actor participation indexes | Specify separate incoming and outgoing access paths and status/expiry ordering. Check expiry synchronously. |
| viewings | Unique broker/request/idempotency key; broker/status/time; possible exclusive active slot | Freeze canonical slot representation and active predicate. Select an atomic concurrency strategy. |
| audit_log | `refs.request,at`; `refs.session,at`; broker scope | Freeze tenant field and necessary tenant-prefixed indexes. |
| notifications | Unique `broker_id,event_key`; `broker_id,read_at,created_at` | Confirm stable pagination and unread null semantics. |
| seed_deployments | Unique `dataset,version,environment` | Verify retry semantics and environment isolation. |
| otp_challenges | Unique `challenge_id`; TTL `expiry` | Check expiry and attempts at consume time, independently of TTL. Freeze tenant ownership. |
| Marketplace (five names) | Unspecified | Later Phase. |

Compare observed ordered keys, index type, uniqueness, sparse and partial behavior, collation, hidden status and TTL independently. A structurally similar compound index with a different leading prefix or partial predicate may not serve the same query. Inspect duplicate risk with bounded server-side aggregates under separate review before any unique index is proposed for rollout.
