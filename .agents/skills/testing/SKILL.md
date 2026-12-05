---
name: testing
description: Write/run PropMesh Vitest, HTTP integration, native Playwright and mock simulator tests; use for features, regressions and release.
---

# Testing

Read docs/test-plan.md and evals/cases.jsonl. Test behavior; failing regression first; use propmesh_test or isolated memory/replset; fixed Clock and synthetic fixtures, never DEMO mutations or real tokens/phones. Mock OpenAI/Graph/OTP; real Playground only approved manual eval. Concurrent two viewing requests on same exclusive slot: exactly one succeeds, ensure explicit idempotency/retry. Cover no auth, pending share, expired window, duplicate, stale actions, model timeout.
Run proposed scripts after F01/F04: npm run typecheck && npm test && npm run build; npm run test:e2e:renter or :agent; npm run simulate. Playwright native WSL Chromium, install with `npx playwright install --with-deps chromium`; desktop/mobile/reduced-motion, failure traces redacted. No extra container. DEV integration, DEMO read-only smoke.
Report commands, counts, failures, skipped/uncovered cases. Do not call task done with failing/skipped P0 tests. If scripts missing, report setup blocker.

Use Vitest for domain/handler/component tests, real HTTP integration for Next runtime/rewrites and Playwright for async Server Components; test next build/start. Do not use Nest-specific helpers.
