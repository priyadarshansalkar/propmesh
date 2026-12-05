# Proposed PropMesh data model for F02 review

The current [data model](../data-model.md) names 14 MongoDB collections for the current product and infrastructure, including provider-only OTP, plus five Later Phase marketplace collections. All are design references. This audit does not freeze schemas. Types below are inferred from the synthetic seed, API boundaries and semantics where the data model leaves them unspecified. Dates serialized as JSON strings in seed should be mapped explicitly to BSON dates for UTC instants and TTL. Collections without seed examples have provisional BSON types and requiredness.

| Collection | Scope and priority | Proposed fields and type evidence | Relationships and purpose |
|---|---|---|---|
| `brokers` | UC1–UC3 P0 | String `_id`, `name`, `office_hours`; string array `languages`. Sender mapping external and console credential model open. | Tenant identity and office profile. Distinguish broker tenant from authorized console principal. |
| `listings` | UC1–UC3 P0 | Numeric integral `_id`; strings `broker_id`, `share`, `city`, `transaction`, `property_type`, `subtype`, `area`, `furnished`, `status`, `address_hidden`; numeric `beds`, `baths`, `rent`; nullable `facing` string and `floor`, `main_road_m` numbers; GeoJSON Point `location`; `available_from` seed date string; array `photos` with element schema open; object `quality` with seed string `status`. Seed additionally has string `title`, `neighbourhood_summary`, nullable numeric `floor_area_sqft`. | Tenant inventory, approved area lookup, geo matching, availability, private photo references and publication quality. |
| `areas` | UC1 P0 | String `name`, string arrays `aliases`, `nearby`, GeoJSON Point `center`. Internal `_id` strategy open. | Canonical KL area names, alias matching and adjacency. |
| `places` | UC1/UC3 P0 | String `_id`, `name`, `type`, `area`; GeoJSON Point `location`. | Area-scoped nearby places and approved neighbourhood facts. |
| `contacts` | UC1–UC3 P0 | String `_id`, `broker_id`; object `identities` with optional string `wa_id`, boolean `phone_verified`, `web_vids` array (string refs inferred); array `personas` with seed strings `type`, `source`, `first_seen`; object `consent` with boolean `whatsapp_opt_in` and nullable instant `opted_out_at`; optional date `delete_after`. Seed adds `display_name`, `created_at`. | Tenant-scoped customer, channel linkage, consent and opt-out. |
| `requests` | UC1–UC3 P0 | String `_id`, `broker_id`, `contact_id`, `persona`, `status`; `filters` object (area and property type strings, numeric budget and beds, nullable per DTO); `must_have`, `nice_to_have` string arrays; `lead_score` object with number `value`, string `band`, string array `reasons`; arrays `shown`, `session_ids`; objects `interview`, `alert` with shape open; optional numeric `listing_id`; integer `revision`. Seed adds `opened_at`. | One need per request, deterministic lead projection, filters, draft interview candidate and CAS. |
| `sessions` | UC1–UC3 P0 | Inferred string `_id`, `broker_id`, `contact_id`, `channel`, `link_type`, `summary`; string-ref array `request_ids`; numeric `turns`, `ai_calls`; date `started_at`, nullable or optional `ended_at` unresolved. | Channel sessions, separate renter/owner threads, bounded summary and usage telemetry. |
| `messages` | UC1–UC3 P0 | Inferred string `_id`, `broker_id`, `session_id`, `contact_id`, `channel_msg_id`, `dir`, `kind`, masked text; dates `at`, `delete_after`; boolean `superseded`. Exact text key and event identity tuple open. | Redacted durable history, replay safety and retention. |
| `share_requests` | UC1 P0 | String `_id`, `renter_broker_id`, `listing_broker_id`, `request_id`, `status`; numeric `listing_id`, integer `revision`; string or null `session_id`; approvals object with seeded `renter_broker` and `listing_broker` booleans; date `expires_at`. Seed adds `created_at`, `historical_only`. | Cross-broker request bound to current revision, both approvals, expiry, listing availability and acting participant. |
| `viewings` | UC2 P0 | String `_id`, `broker_id`, `contact_id`, `request_id`, `idempotency_key`, `status`, `preferred_day`, `preferred_time`; numeric `listing_id`, integer `revision`; `verification` object; `owner_availability` seeded string. Seed adds `created_at` and synthetic-only verification marker. | Viewing lifecycle, owner/keyholder availability, renter consent and verification. Canonical slot time and concurrency rules open. |
| `audit_log` | UC1–UC3 P0 | Inferred date `at`, strings `action`, `tool`, `reason`, `correlation_id`, object `refs`; `actor` representation open. Explicit tenant key needs freeze. | Redacted audit history, traceability and scoped reads. |
| `notifications` | UC1–UC3 P0 | String `_id`, `broker_id`, `event_key`, `type`; `entity_id` string in seed, typed reference mapping open; date `created_at`, nullable date `read_at`. | Tenant portal notifications, dedupe, unread display. |
| `seed_deployments` | F03 infrastructure P0 | Inferred strings `dataset`, `version`, `environment`, `checksum`, `status`; object `counts`; date `applied_at`. | Idempotent deployment history and recovery. |
| `otp_challenges` | UC2 provider-only P0 | Inferred strings `challenge_id`, `contact_id`, digest encoded string or binary; date `expiry`, nullable date `consumed_at`; integer `attempt_count`. Tenant scope needs freeze. | Short-lived, single-use challenge with real provider. |
| `service_providers` | Marketplace Later Phase | Schema and indexes unspecified. | Provider directory. |
| `service_requests` | Marketplace Later Phase | Schema and indexes unspecified. | Service intake and classification. |
| `service_quotes` | Marketplace Later Phase | Schema and indexes unspecified. | Provider quotes and human approval. |
| `service_jobs` | Marketplace Later Phase | Schema and indexes unspecified. | Scheduled work and completion. |
| `service_reviews` | Marketplace Later Phase | Schema and indexes unspecified. | Post-service feedback. |

See [proposed index comparison](05-index-comparison.md) for ordered key candidates. Field types above do not establish requiredness for seed-only keys. GeoJSON coordinates are numeric longitude/latitude pairs. Empty fixture arrays cannot establish an element shape. Synthetic examples of contacts, requests, viewings, shares and notifications remain isolated from live authorization, booking and delivery.

The nine entity JSON fixture files illustrate collections. The dataset manifest and image manifest are packaging and asset-planning artifacts. The image manifest describes planned slots and private storage paths. It does not establish a collection or available image. Zod `Inbound`, `Filters`, `PendingCard`, `AuthorizedCard`, `Action` and `ChatResponse` describe transport boundaries, including opaque references and strict projections. They are distinct from persistence schemas.

UC4 tenancy documents, UC5 inspections and UC6 maintenance triage are Later Phase. The product spec defines their workflow direction without freezing collection names or fields. F02 still needs decisions on managed broker login/sender mapping, UC3 draft placement, durable inbox/outbox, lead-event dedupe and opaque action persistence. Redis keys for quotas, replay, buffering, rate limits and ephemeral session state do not imply MongoDB collections.

## Proposed relationships

Edges express documented or inferred references, with application-layer scope checks. Notification targets, audit refs and external sender mappings remain open. The optional request-to-listing edge is inferred from `requests.listing_id`.

```mermaid
erDiagram
  brokers ||--o{ listings : owns
  brokers ||--o{ contacts : scopes
  brokers ||--o{ requests : scopes
  brokers ||--o{ sessions : scopes
  brokers ||--o{ messages : scopes
  brokers ||--o{ viewings : scopes
  brokers ||--o{ notifications : receives
  areas ||--o{ listings : classifies
  areas ||--o{ places : contains
  contacts ||--o{ requests : opens
  contacts ||--o{ sessions : uses
  contacts ||--o{ messages : participates
  contacts ||--o{ viewings : requests
  contacts ||--o{ otp_challenges : verifies
  sessions }o--o{ requests : links
  sessions ||--o{ messages : contains
  sessions o|--o{ share_requests : originates
  listings o|--o{ requests : optional_target_inferred
  listings ||--o{ share_requests : subject
  listings ||--o{ viewings : subject
  requests ||--o{ share_requests : initiates
  requests ||--o{ viewings : initiates
  brokers ||--o{ share_requests : renter_broker
  brokers ||--o{ share_requests : listing_broker
  audit_log
  seed_deployments
```
