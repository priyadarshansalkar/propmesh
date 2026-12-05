---
name: security-review
description: Review changes against PropMesh SECURITY.md; use before commit for inputs, tools, prompts, auth, logging, dependencies or data.
---

# Security Review

1. Read SECURITY.md; review git diff, staged diff and new files, including generated mocks. Check ignored .env files, public bundles, logs, source maps, private photos. Use secret scanning if available, targeted patterns without printing matched values; placeholders permitted in .env.example. Never include raw credentials in report.
2. Walk every SECURITY.md checklist item checked/N/A/failed. Fake compromised model, direct/indirect injection, tenant/IDOR, dual approvals, stale action, OTP/consent, STOP/language/rate, CSRF/XSS/NoSQL, signature/window, no arbitrary query/tool, media, budget. Inspect DEV/DEMO isolation.
3. Dependency changes npm audit (report actual results; don't blindly upgrade). Fail closed. Exposed secret: notify lead, revoke/rotate, investigate history; no commit.
Output PASS | PASS WITH NOTES | FAIL; Blockers file:line/fix; Should fix; checklist evidence. Blocker prevents commit/release.

Next.js specific: test server-only imports, NEXT_PUBLIC_ secrets, RSC/HTML and prefetch leakage, authenticated response/image cache, direct route auth and CSRF via rewrites. Do not trust middleware as authorization.
