# api — Dev 3 / feat/backend-api
Read root AGENTS.md, SECURITY.md, ARCHITECTURE.md and assigned tasks. Own apps/api, backend tests; security P0, domain ports, channel adapters, seed scripts only delegated; no shared edits without lead.
No implementation exists yet; F01 scaffolds apps. Use relevant skills.

Next.js API: src/app/**/route.ts uses Web Request/Response, Node.js runtime, explicit no-store for private data, server-only infrastructure; handlers validate/auth/authorize and call application/domain. No static export, Edge DB runtime, request-local timers or serverless in-memory authority. Vitest and real HTTP integration.
