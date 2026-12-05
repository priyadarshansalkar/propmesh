# PropMesh coding instructions (all agents)
Scope: UC1–UC3, English only, KL city residential rentals (apartments/landed). UC4–UC6 and services marketplace later phase. Read START-HERE.md, ARCHITECTURE.md, SECURITY.md and task-specific docs before edits. Use relevant `.agents/skills/` (architecture-review, debugging, feature-implementation, security-review, testing); explicit read is fallback if CLI does not discover them. Original skills and legacy UC1 archive are evidence only.

- Work assigned task and branch; read nearest AGENTS.md. Shared contracts, tokens, seed, root scripts/lockfile lead-owned; request changes, do not modify another app. No master push, force push, unsolicited deploy, credential access or network spending. Separate worktree/branch for independent backend tasks, no simultaneous edits of same files.
- TS strict, no any, schema first Zod, explicit mappers. Code decides identity, access, matching, lead score, approval, booking, effects; AI extracts, classifies and explains via bounded allowed tools. Do not infer permission from persona or text. No raw entities at client/model boundary. UTC storage, Asia/Kuala_Lumpur presentation. Validate all input and output. Fail closed.
- Guest Web with server cookies, broker console authenticated. No raw DB, arbitrary URL, shell or query tool. No private listing/contacts/photos before authorization. Never implement mock OTP as live verification. STOP no AI; no out-of-window WA sends; no templates or broker WhatsApp notification registration. Preserve D24/D25 rules in SECURITY.md.
- Test first, then minimal changes, typecheck, tests, build, relevant Playwright (native Chromium in WSL); do not report tests not run. Never test destructive actions on DEMO or use real phones/tokens in automated tests. Redact logs/traces. No silent test skips.
- React bottom chat, manual filters sync, mobile keyboard/safe area, accessible reduced motion, no heavy animation libs. Two portals share design tokens, contracts and approved common UI primitives only; use sanitized mocks before API.
- At task completion: summarize diff, tests/pass counts, unresolved risks, next dependency. Lead approves contract changes and release. No scope creep.

- The repository root is the single Next.js app. `src/app/(renter)` owns renter pages and `src/app/agent` owns agent pages. API, probes and webhook handlers live under `src/app` and use the Node.js runtime. Only API-side code imports server infrastructure. Do not cache personalized responses or private media. Keep existing API paths and collection names. Use Vitest and production HTTP smoke tests.

- Local app port is 3000. Both portals use same-origin `/api` requests. See [deployment](docs/deployment.md) and [local commands](docs/local-commands.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
