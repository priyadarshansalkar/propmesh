# F03 seed and mock report

F03 and F03.1 are complete. The operator confirmed the isolated integration, local seed and independent read-only verification from normal WSL. The canonical v1.0.0 seed, frozen `@propmesh/contracts@0.4.0`, 41 HTTP method assignments and 22 proposed MongoDB collections are unchanged. This closure made no database writes.

## Acceptance results

| Check | Result | Actual evidence |
|---|---|---|
| Canonical integrity and references | PASS | `npm run seed:validate` and `npm run prework:validate` passed. The new validator checks the pinned manifest checksum, all 10 canonical payloads, exact file coverage, dimensions of the fixture set, IDs and cross-record references. It found 32 listings, including 26 apartments and six landed properties. |
| Deterministic MongoDB transformation | PASS | Tests and local dry run produced 75 catalog documents: 3 brokers, 8 areas, 32 places and 32 listings. Numeric listing IDs are stable, area IDs use canonical names, dates map to UTC BSON dates and planned photos stay empty. |
| Write scope and recovery | PASS | Test doubles cover collision before writes, foreign-reference drift, partial failure and replay without overwriting runtime edits. The operator confirmed the isolated WSL integration against `propmesh_test`, which exercises interruption, retry and repeated apply. |
| Local MongoDB deployment and database counts | PASS, manual WSL | The operator confirmed a successful seed into `propmesh_local` and independent read-only verification. Both `propmesh_local` and `propmesh_test` contained 3 brokers, 8 areas, 32 places and 32 listings, for 75 catalog documents per database. The prior sandbox probe returned `EPERM` and its escalation request was rejected. That sandbox limitation remains, but the manual run resolves F03 acceptance. |
| Target safety | PASS | Offline local, DEV and DEMO dry runs produced a catalog-only plan. Tests reject non-loopback local URIs, mismatched environments, foreign database names and missing DEMO confirmation. No DEV, DEMO or `housing_agent` connection or write was performed. |
| Portal mocks and UC1–UC3 examples | PASS | Generated four files and checked them against the frozen schemas and deterministic projection. Renter has exact results and an exact six-field coarse pending card. Agent mocks are scoped to one synthetic broker with labelled historical examples. UC2 starts pending verification and UC3 starts an incomplete owner draft. |
| Placeholder and image pipeline | PASS offline | The checked-in generic WebP is 480×320 and contains no property photograph. The plan reports 64 slots and 14 priority slots. An injected test raster verified the 1200×800 WebP transformation and versioned digest. |
| Private Vercel Blob boundary | PASS with test double | The interface enforces private conditional puts, stable paths, digest checks and no overwrite. Tests verify idempotent reuse and rejection of mismatched or corrupted bytes. |
| Real image generation and Blob upload | DEFERRED | The run was authorized for plan and offline pipeline only. No paid image provider, real SDK adapter or private store was invoked. A future separately approved image run writes a new asset-version manifest. |
| Automated tests and typechecks | PASS | `npm run seed:test`: 12 tests. `npm test`: 40 workspace tests. `npm run seed:typecheck` and `npm run typecheck` passed. |
| Lint | PASS | Seed source lint and workspace source lint passed with generated Next output excluded. The two existing PostCSS export warnings remain. |
| Production builds | FAIL in this session | `npm run build` exited 1. Both portals hit Turbopack socket-binding errors. The API compiled, then Next could not parse TypeScript `--showConfig` output. These are the same environment failures investigated during F02 review. |
| Browser demonstration | BLOCKED | Native browser verification was not run because this session cannot bind local sockets and F03 introduces fixtures rather than portal flows. |

## Scope and handoff

The only seed writes supported by the authorized F03 run target the explicitly confirmed local or isolated test database. Cloud commands default to offline planning and require separately authorized release context before apply. Historical contact, request, viewing, share and notification fixtures never enter the catalog store. The planned asset manifest does not make listing photos available.

See the [seed guide](../seed/README.md) for dry-run, apply, readback and isolated integration commands. The [mock guide](../mocks/README.md) describes fixture use. The operator's WSL evidence closes F03 local acceptance. F04 requires separate approval and its own build and smoke evidence.

No changes were made to the canonical seed, shared contracts or database audit. No paid images were generated. No commit, push or deployment was performed.

## F03.1 local CLI regression

### Reproduction and root cause

On Node 24.23.0 and npm 11.21.3, `npm run seed:local -- --dry-run` reproduced the WSL failure with exit status 1. Temporary diagnostics were limited to that exact command and this known parser error. They exposed the trace below and were removed after diagnosis. The workspace path is shortened in the trace.

```text
TypeError [ERR_PARSE_ARGS_UNKNOWN_OPTION]: Unknown option '--dry-run'. To specify a positional argument starting with a '-', place it at the end of the command after '--', as in '-- "--dry-run"'
    at checkOptionUsage (node:internal/util/parse_args/parse_args:102:13)
    at node:internal/util/parse_args/parse_args:377:9
    at parseArgs (node:internal/util/parse_args/parse_args:374:3)
    at main (scripts/seed/cli.ts:8:35)
    at scripts/seed/cli.ts:78:1
```

`parseArgs` only registered `--db`, `--confirm`, and `--apply`. It rejected the unknown switch before loading fixtures, reading MongoDB environment settings, or opening a connection. The earlier successful run used `npm run seed:local -- --db propmesh_local`, which selected the implicit dry-run path because it omitted `--apply`. The commands differed. The import graph loaded on Node 24 and the earlier command still passed, ruling out a missing import or MongoDB configuration as the cause of this error. The original eight tests exercised seed functions and target guards, with no subprocess coverage of the npm entry point.

The CLI now registers `--dry-run`, defaults only a local offline plan to `propmesh_local`, and rejects using `--apply` with it. The plan returns before importing the MongoDB deployment module and reports `total_documents: 75`. Apply and readback still require explicit matching targets and retain the prior environment and URI guards. Errors use static, actionable parser and target messages. Raw driver messages, unknown argument values, credentials and stacks are omitted from normal CLI diagnostics.

### Verification after the fix

| Check | Result | Actual evidence |
|---|---|---|
| Exact npm dry-run command | PASS | Exit 0 and JSON counts of 3 brokers, 8 areas, 32 places and 32 listings, total 75. |
| F03 regression tests | PASS | `npm run seed:test` passed 12 tests, including four new tests calling the real npm CLI. The tests cover offline execution with deliberately incompatible database environment values, the prior command form, the isolated test plan, mode and target rejection, and sanitized diagnostics. All four new cases failed before the fix. |
| Workspace tests and types | PASS | `npm test` passed 40 tests. `npm run typecheck` and `npm run seed:typecheck` passed. |
| Lint | PASS | Seed source and workspace source lint passed with generated Next.js files excluded. Two pre-existing PostCSS warnings remain. |
| Canonical validation | PASS | `npm run seed:validate` and `npm run prework:validate` passed all 10 payload checksums and the 32-listing checks. |
| Live MongoDB integration | PASS, manual WSL | The earlier sandbox attempt returned `EPERM` and stopped before writes. The operator subsequently confirmed the isolated integration in normal WSL. |

Use the exact [WSL commands and environment settings](../seed/README.md#f03-local-workflow) for isolated integration and read-only verification. No frozen contracts, HTTP assignments, collection plans, canonical fixtures or audit reports changed in F03.1. No cloud seed, paid image generation, commit, push, or deployment was performed. F04 was not started.

## F03 closure and F04 readiness

The operator confirmed dataset `propmesh-kl-synthetic`, version `1.0.0`, manifest checksum `cafa894b67066c497aca064a35df9d859faf3b43deb7c33094bc64700721e439`, and the expected 75 catalog documents in each local database. Closure verification reran the exact CLI dry run, all 12 F03 tests, all 40 workspace tests, seed and workspace typechecks, seed and workspace source lint, and both offline seed validators. All passed. Workspace source lint excluded generated Next output and retained two existing PostCSS warnings.

The diff review found no credentials, private keys, known token patterns, dumps or unrelated artifacts among the commit candidates. The synthetic redaction canary is intentional. The contract package and lockfile, 41 handler assignments, 22 proposed collections, canonical fixtures and database audit have no diff from the baseline. Dry runs return without a MongoDB import and reject simultaneous apply. Local writes still require an explicit matching database and confirmation and a direct loopback target. Cloud apply still requires environment-scoped config and explicit confirmation. Historical workflow examples remain mock-only.

F03 satisfies its [acceptance criteria](../tasks/00-foundation/F03.md) through offline validation and the operator's isolated WSL integration. No F03 closure blocker remains. Pending separately under [F04](../tasks/00-foundation/F04.md) are production build success for all three apps in a suitable WSL process/socket environment, native Chromium launch and Playwright smoke, and real HTTP through both portal rewrites with cookie isolation and private-cache checks. The approved workspace manifest, lockfile, contracts, seed and mocks are available for those checks. The Playwright Chromium executable was present in this session, but browser launch was not tested. The scaffold already pins the Playwright dependency. The mock provider harness and any F04 config are still F04 implementation work. The lead controls baseline publication after evidence and approval. Atlas inventory and the fresh npm audit remain tracked under B01 and Q06. Paid images and private Blob deployment remain separate approvals.

Recommended commit message: `feat(seed): finalize guarded F03 catalog seeding and mocks`
