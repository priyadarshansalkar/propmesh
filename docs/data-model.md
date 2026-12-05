# Data model (MongoDB collections, Redis)
Preserve numeric listing `_id` and brokers brk_07/brk_12; add brk_15 fixture. Mongo internal ids are not authorization. All timestamps UTC; format MYT. Indexes in proposed scripts/indexes.ts; use unique constraints, scoped queries, CAS revisions, TTL only for disposable records, not live permission decisions.

| Collection | Required fields / relationship | Indexes |
|---|---|---|
| brokers | _id,name,languages,office_hours; sender mapping external | unique _id |
| listings | _id numeric,broker_id,share,city,transaction,property_type,subtype,area,beds,baths,rent,furnished,facing,floor,main_road_m,location GeoJSON,status,available_from,photos[],quality,address_hidden | broker_id/status/area/beds/rent; share/status/area/beds/rent; location 2dsphere |
| areas | name,aliases,center,nearby | unique name |
| places | _id,name,type,area,location | unique _id; area/type; 2dsphere |
| contacts | _id,broker_id,identities{wa_id?,phone_verified,web_vids},personas,consent,delete_after? | partial unique broker_id/identities.wa_id; broker_id/identities.web_vids; TTL only approved retention |
| requests | _id,broker_id,contact_id,persona,status,filters,must_have,nice_to_have,lead_score{value,band,reasons},shown,interview,listing_id?,alert,session_ids,revision | broker_id/contact_id/status; broker_id/persona/status/filters.area |
| sessions | _id,broker_id,contact_id,channel,request_ids,link_type,turns,ai_calls,summary,started_at,ended_at | broker_id/contact_id/started_at |
| messages | _id,broker_id,session_id,contact_id,channel_msg_id,dir,kind,masked text,at,superseded,delete_after | unique scoped channel_msg_id; session_id/at; TTL delete_after |
| share_requests | _id,renter_broker_id,listing_broker_id,listing_id,request_id,session_id,revision,approvals,status,expires_at | unique renter_broker_id/request_id/revision/listing_id; actor participation indexes |
| viewings | _id,broker_id,contact_id,request_id,listing_id,preferred_day/time,status,verification,owner_availability,revision,idempotency_key | unique broker/request/idempotency_key; broker/status/time; exclusive active slot if applicable |
| audit_log | at,actor,action,tool,refs,reason,correlation_id | refs.request/at; refs.session/at; scoped broker |
| notifications | _id,broker_id,event_key,type,entity_id,created_at,read_at | unique broker/event_key; broker/read_at/created_at |
| seed_deployments | dataset,version,environment,checksum,status,counts,applied_at | unique dataset/version/environment |
| otp_challenges (provider only) | challenge_id,contact_id,digest,expiry,attempt_count,consumed_at | unique challenge_id; TTL expiry |

Lead management projection of requests, not separate leads collection. Contacts can have multiple renter/owner requests; guest sid/vid random, WA identity scoped to receiving sender + configured broker; only verified link merges. Renter and owner threads separate. Use durable outbox/event persistence for retries; ratify storage/index with lead before implementing. Atomic single-doc CAS; multi-doc effects transaction (replica set) or explicitly recoverable idempotent event flow. No double slot. Never rely on TTL for authorization. 

Redis env prefix `local:`, `dev:`, `demo:`; `sess:{broker}:{channel}:{sender}` live request, persona, filters, shown A/B/C (internal IDs), stage, revision, consent, last 6–10 accepted messages, summary; 2h web idle/24h WA. `lock`, `ver`, `buf`, `first`, `out`, `sess:idle`, `seen`, `rate`, `dup`, `budget`, `action` scoped keys, expiring. Durable Mongo writes as changes occur; expiry loses cache only. Opaque action id scoped actor, session, request, revision, purpose, expiry. Idle sweep idempotent. No cross-environment secrets.

Later phase only: service_providers, service_requests, service_quotes, service_jobs, service_reviews; no collections provisioned now. Reuse private media/tenant scope/audit; human quote and liability decisions.

F02 must freeze broker login credentials/identity mapping (hashed or managed auth, never seed plain passwords), listing draft storage (requests.interview or dedicated collection), durable inbox/outbox, lead-event dedupe and action registry persistence/indexes. These are design items, not provisioned tables.
