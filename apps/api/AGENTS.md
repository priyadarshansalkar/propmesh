# api — Dev 3 / feat/backend-api
Read root AGENTS.md, SECURITY.md, ARCHITECTURE.md and assigned tasks. Own apps/api, backend tests; security P0, domain ports, channel adapters, seed scripts only delegated; no shared edits without lead.
No implementation exists yet; F01 scaffolds apps. Use relevant skills.

Next.js API: src/app/**/route.ts uses Web Request/Response, Node.js runtime, explicit no-store for private data, server-only infrastructure; handlers validate/auth/authorize and call application/domain. No static export, Edge DB runtime, request-local timers or serverless in-memory authority. Vitest and real HTTP integration.

Local API development and production startup use port 3001.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
