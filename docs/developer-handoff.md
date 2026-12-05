# Developer handoff

The contract owner approved F02 and F02.1 at the design level. Use the frozen [API contract v0.4.0](api-contract.md), [handler assignments](route-ownership.md), and [data model](data-model.md). The baseline has 41 HTTP method assignments and 22 named MongoDB collections. The [project status](open-items.md) lists pending production, integration, database and audit checks. Foundation dependencies and the lead's baseline publication still govern branch handoff.
Each developer runs `git switch dev && git pull --ff-only origin dev`, then creates the assigned branch if it does not exist, or checks out their existing branch. Run `npm ci` after lead publishes the lockfile. Open Codex from repo root. Use the prompt for your role, then proceed one task at a time.

| Role | Branch | Task files | Local entry |
|---|---|---|---|
| Dev1 | feat/renter-portal | tasks/01-renter/R01–R08 | localhost:5173 |
| Dev2 | feat/agent-portal | tasks/02-agent/A01–A08 | localhost:5174 |
| Dev3 | feat/backend-api | tasks/03-backend/B01–B09 | localhost:3001 |
| Dev4 | feat/ai-evaluation | tasks/04-ai-qa/Q01–Q06 | Playground and test runner |

## Dev1 prompt
Read root and apps/renter/AGENTS.md, docs/design.md, docs/api-contract.md, tasks/01-renter/R01.md and feature-implementation/testing skills. Work R01 first using MagicPath shared project or approved export. Use sanitized mocks. Never modify agent/API/shared contracts. After acceptance proceed R02 etc; run renter tests and build before PR.

## Dev2 prompt
Read root and apps/agent/AGENTS.md, docs/design.md, docs/product-spec.md, docs/api-contract.md, tasks/02-agent/A01.md and relevant skills. Work A01 first, five navigation modules + bell. Keep UC3 in My Inventory, approvals/notifications in portal. Use sanitized broker-scoped mocks. Do not edit API/renter/shared contracts. Test and PR to dev.

## Dev3 prompt
Read root and apps/api/AGENTS.md, SECURITY.md, ARCHITECTURE.md, docs/data-model.md, docs/api-contract.md, tasks/03-backend/B01.md and relevant skills. Start B01, no provider calls until approved. Coordinate contract issues with lead. Split independent B tasks into distinct worktrees only after dependencies; never concurrently edit same files. Test Vitest and real HTTP integration plus security before PR.

## Dev4 prompt
Read root and prompts/AGENTS.md, docs/product-spec.md, docs/whatsapp.md, docs/test-plan.md, evals/cases.jsonl, tasks/04-ai-qa/Q01.md. Use Playground with synthetic tool outputs, version prompts and expected states. Mock providers, do not change runtime code. QA evidence records exact tests, failures and blockers; do not sign off with P0 failures.

All: `git diff --check`, review staged and new files, run relevant tests, commit only owned paths, push own branch, PR into dev. Lead controls master/DEMO.
