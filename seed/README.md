# Canonical synthetic seed v1.0.0
All facts fictional; historic demo states are illustrative and never grant real verification, consent, access, approval or WA identity. Historical share rows expired/current-check at runtime; don't bypass expiry. Owner/keyholder agreement and OTP must happen through current authorized flow. For live demo start fresh requests; no fixture grants. No phone numbers. Original 26 IDs retained, six landed added; #95 injection isolated in tests/fixtures. 64 image slots planned; no WebP generated. Priority 7 listings ×2; generate once using approved OpenAI image model, Sharp resize WebP/strip metadata, stable paths/checksums. New immutable version once assets generated; don't mutate released version. If no images use local generic placeholder, no fake image availability. All fixtures use stable IDs, historical dates; active appointments choose actual proposed dates using injected clock, do not fake existing confirmations. 

`node scripts/validate-prework.mjs` checks manifest hashes, counts, references and pending DTO offline. F03 implement CLI seed:validate/mocks/local/dev/demo/verify and images:generate, local dry run, explicit target DB and prefix guard, private blob missing uploads first, deterministic upserts seed-owned fields only, preserve live state, partial recovery audit, explicit demo approval. No cloud writes from this package. Env credentials outside git. No copy DEV live DB to DEMO, no drop. Tests use separate propmesh_test and deterministic clock.

**Historical fixtures safety:** contacts, requests, viewings, shares and notifications in this version are synthetic dashboard examples. F03 must keep historical records read-only and exclude them from active booking, approval, identity linking, notification delivery and permission lookups. Default cloud seed imports catalog only (brokers, listings, areas, places, approved assets); use historical examples only in an isolated, explicitly labelled mock/demo fixture projection. For functional demos create fresh authorized requests. Do not make historical rows into active grants by rewriting dates.

## F03 local workflow

Run from the repository root on Node 24.

```bash
npm run seed:validate
npm run seed:mocks
npm run seed:local -- --dry-run
npm run seed:local -- --db propmesh_local --apply --confirm propmesh_local
npm run seed:verify -- --db propmesh_local --confirm propmesh_local
npm run seed:test
npm run seed:typecheck
npm run seed:integration -- --apply --db propmesh_test --confirm propmesh_test
```

The dry run validates the anchored v1.0.0 manifest and every payload without importing the MongoDB deployment module. It needs no environment variables or running database. It defaults to `propmesh_local`, with optional `--db propmesh_local` or `--db propmesh_test`. The older `--db propmesh_local` form remains an offline plan when `--apply` is absent. The CLI rejects combining `--dry-run` and `--apply`. The apply writes only 3 brokers, 8 areas, 32 places and 32 listings, plus one deployment ledger row. IDs stay stable, area IDs are canonical names, and availability dates become UTC BSON dates. A deployment refuses foreign IDs before writing and verifies the exact managed counts, collection totals, ownership and references after applying. Existing managed rows use insert-only upserts, which preserve runtime edits. Retries repair missing catalog rows and preserve the first completed ledger entry. Historical contacts, requests, appointments, shares and notifications exist only in mock projections.

Writes and verification require an explicit `--db` and matching `--confirm`. They accept only direct loopback MongoDB for local targets. The CLI uses `F03_MONGODB_URI`, then `MONGODB_URI`, then `mongodb://127.0.0.1:27017/`. If set, `APP_ENV` must be `local`, `MONGODB_DB` must match the selected database, and `REDIS_PREFIX` must be `local:`. The CLI does not load `.env.local` or application env files. Supply authenticated URIs in the shell environment without putting them in command arguments. CLI diagnostics do not echo driver errors or connection strings.

Run the repeat-apply and interruption check from normal WSL against the isolated synthetic test database. This writes only to `propmesh_test` and does not drop or reset it.

```bash
APP_ENV=local MONGODB_DB=propmesh_test REDIS_PREFIX=local: \
  F03_MONGODB_URI=mongodb://127.0.0.1:27017/ \
  npm run seed:integration -- --apply --db propmesh_test --confirm propmesh_test
```

Read back an already-applied local catalog without writing.

```bash
APP_ENV=local MONGODB_DB=propmesh_local REDIS_PREFIX=local: \
  F03_MONGODB_URI=mongodb://127.0.0.1:27017/ \
  npm run seed:verify -- --db propmesh_local --confirm propmesh_local
```

`npm run seed:dev -- --db propmesh_dev` and `npm run seed:demo -- --db propmesh_demo` default to offline catalog-only plans. Actual cloud promotion is outside this F03 run. A later authorized operator must opt in with `--apply` and supply the matching `APP_ENV`, `MONGODB_DB`, `REDIS_PREFIX` and environment-scoped Atlas URI. DEV requires `--confirm propmesh_dev`, and DEMO requires `--confirm SEED-DEMO`. No approved asset bytes are attached to the current catalog.

## Image and private Blob workflow

`npm run images:generate` prints only the planned and priority counts. The pipeline in `scripts/seed/assets.ts` exposes an injected generator for the fourteen priority images, normalizes supported single-frame rasters to 1200×800 WebP without source metadata, and returns checksummed bytes and a separate immutable asset-version manifest. The approved generation adapter and cost authorization must be supplied separately. A private Blob adapter implements checksum reads and conditional, no-overwrite puts. Publish and verify missing private bytes before attaching any later approved asset references, and reject a conflicting checksum. No paid generation or Blob access occurs from these CLI commands. The mock placeholder is a local raster file and is not a listing photo.
