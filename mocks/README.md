# Sanitized development mocks

Regenerate these fixtures with `npm run seed:mocks`. The generator projects synthetic data into the frozen contract shapes and emits four files.

| File | Use |
|---|---|
| `renter/exact.json` | UC1 own-broker exact results. |
| `renter/pending.json` | UC1 pending collaboration response with six coarse card fields and the fixed pending presentation. |
| `agent/dashboard.json` | One synthetic broker's inventory, counts, redacted notifications and read-only historical examples. |
| `scenarios.json` | UC1 renter flow, UC2 pending-verification flow and UC3 owner draft for broker review. |

Use these fixtures only with mock transports. The `mock_` references are display fixtures and are never persisted as authorization, OTP, booking or delivery state. Historical examples are labelled and contain no contact names, addresses, private media or current approvals. Start interactive scenarios with an injected clock and fresh mock state. UC2 remains pending until simulated verification in the test transport. UC3 starts as an incomplete draft that still needs human review.

`assets/property-placeholder.webp` is a local generic illustration. A portal can import it in its mock fixture adapter or use it as a UI fallback. Keep it separate from `photo_refs`, which remain empty until authorized media exists.
