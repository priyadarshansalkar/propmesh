# Project status and open items

F02 and F02.1 are **complete at the contract-design level** with contract-owner approval. The frozen package is `@propmesh/contracts@0.4.0`, with 41 method assignments and 22 proposed MongoDB collections. F03 and F03.1 are complete. The operator confirmed the isolated MongoDB integration, local seed and independent read-only verification in normal WSL, with 75 catalog documents in each database. [F03 verification](f03-seed-report.md) distinguishes the successful manual run from the sandbox loopback restriction. F04 awaits approval. The [remediation report](f02-remediation-report.md) records the evidence and the limits of verification.

| Pending acceptance check | Owning story | Status |
|---|---|---|
| Production builds for the API and both portals | [F04](../tasks/00-foundation/F04.md) | Prior build attempts failed. Confirm in a suitable local environment. |
| Live HTTP through both portal rewrites and direct API security checks | [F04](../tasks/00-foundation/F04.md) and [B01](../tasks/03-backend/B01.md) | Unverified. Prior local socket binding was blocked. |
| Observed Atlas schema and index compatibility | [B01](../tasks/03-backend/B01.md) | Unverified. The audit contains no live observations. |
| MongoDB atomic share, STOP, slot and lead behavior | [B03](../tasks/03-backend/B03.md), [B04](../tasks/03-backend/B04.md) and [B05](../tasks/03-backend/B05.md) | Policy tests passed. Database races and persistence were not exercised. |
| Fresh npm dependency audit | [Q06](../tasks/04-ai-qa/Q06.md) | Unverified. The registry advisory endpoint was unavailable in the review environment. |

## Other open items
- Confirm Vercel account/repo permissions, serverless durable WA worker, private Blob stores; verify same-origin rewrites/auth.
- Verify MagicPath collaborator quota and Codex plugin; export fallback. Confirm actual current plan/terms as needed.
- Real OTP provider and verified test recipients; no bypass. If not available, pending_verification only.
- Image generation approved cost/model and real private asset manifest; no images generated yet.
- Run old and new matching regression; new landed listings may affect R3; separate fixture scopes where necessary.
- Verify all fixture coordinates as synthetic within intended KL scope; no real factual claims.
- Verify Node 24 on the intended Vercel projects and review the pinned dependency set with current advisory evidence before release.
