---
name: debugging
description: Reproduce PropMesh problems with mock simulator or Playwright; isolate the failing layer and add a regression test.
---

# Debugging

1. Reproduce with local mock UI/Playwright or `npm run simulate` after F04; dry-run sends, never real credentials. If live WA only, docs/whatsapp.md troubleshooting.
2. Observe redacted logs and scoped messages, requests, viewings, share_requests, audit_log, notifications, Redis version; don't print raw secrets. Isolate adapter/signature/dedupe -> guard -> trusted broker/contacts.identities.wa_id -> model -> schema/tool auth -> domain -> Mongo/Redis -> renderer/Graph/Blob. Check browser proxy and state revision for UI.
3. One hypothesis/change, record ruled-out causes. Domain bugs fixed in domain, prompt errors in prompt/tool schema + eval, not regex hacks; renderer bugs use contract fixtures. E11000 may be expected dedupe/slot race; investigate idempotency. Use fixed clock; do not reseed DEMO.
4. Add regression, typecheck/test/build, relevant Playwright; security-review if inputs/auth/logs affected.
Report root cause, evidence, fix, test counts and docs/open-items.md follow-up.

For Next.js, inspect server/client boundaries, app-root environment loading, API_ORIGIN build-time rewrites, actual Set-Cookie/Origin headers and RSC/cache behavior. Diagnose real HTTP before changing domain rules.
