# Route ownership (freeze with F02)
All paths below are relative to apps/api/src/app. Route Handlers delegate to owned domain/application. API owner can integrate sequentially or coordinate explicit file ownership across worktrees; no shared composition root simultaneous edits. F01 creates health/ready shells and B01 replaces readiness with real checks. F02 assigns exact paths and types; if missing, lead approves change before UI uses it.
| Task | HTTP path ownership |
|---|---|
| B01 | health, ready, /api/auth/**, guest session/CSRF (exact F02) |
| B02 | /api/renter/state, filters, properties/[detail_ref], photos (F02 exact path) |
| B03 | /api/shares/**, /api/console/shares and network |
| B04 | /api/chat/**, conversation/worker core |
| B05 | /api/renter/viewings, otp/**, /api/console/viewings/**, leads |
| B06 | /api/console/inventory/**, listing-drafts/**, authorized upload |
| B07 | /webhook/wa, channel renderer, worker adapter |
| B08 | /api/notifications/**, console dashboard read projection (F02), release integration |
Backend owner handles shared composition integration after task branches. Cross-domain tests use contracts and ports; no fake auth in production. B09 separate image script worktree only.
