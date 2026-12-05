# PropMesh v3.0

PropMesh runs as one Next.js app from the repository root. Open `/` for renters and `/agent` for agents. See the [local commands](docs/local-commands.md) and [Vercel deployment guide](docs/deployment.md).

F01 scaffolds three Next.js workspaces. F02 and F02.1 are complete at the contract-design level, with the shared contracts frozen at `0.4.0`. See [project status](docs/open-items.md) for pending runtime acceptance. Read START-HERE.md first. This is the fresh monorepo baseline, not an overlay on the old repo. Five supplied skills are adapted and installed at `.agents/skills/<name>/SKILL.md`; their originals are archived under reference/. No secrets, real contacts or generated property photos included. Use only synthetic data. Follow event rules before starting implementation.

Authority: SECURITY.md, ARCHITECTURE.md, docs/product-spec.md, docs/data-model.md and docs/api-contract.md together govern implementation; root AGENTS.md governs workflow. Current decisions supersede archived references (older framework layouts, legacy branch names, UC1-only, templates, prior scoring, old envs). Resolve new conflicts with lead before coding; deny unsafe actions. `reference/` is not runtime input, not copied to public assets and not automatically loaded as instructions. See docs/reconciliation.md.

Offline check: `node scripts/validate-prework.mjs` (Node 24 recommended; no npm install needed). Phase 0 runtime acceptance and foundation handoff follow the [task index](tasks/README.md).
