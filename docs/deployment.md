# Environment and release
Run the app from the repository root with Node.js 24 and use [local commands](local-commands.md) to start MongoDB and Next.js. Use `propmesh_local` for local data and `propmesh_test` for isolated tests. Give each hosted environment its own database and least-privilege credentials.

Create one Vercel project with the repository root as its Root Directory, the Next.js framework preset, and Node.js 24. Use `npm ci` for installation and `npm run build` for the build. Leave the output directory at the framework default. Both portals, `/api/*`, `/health`, `/ready`, and `/webhook/wa` use the project's domain. Remove any separate API rewrite or old Root Directory override. See the [Vercel Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs).

Set server environment variables for live integrations in the one Vercel project, with separate values for Preview and Production as appropriate. Use `.env.example` as the variable reference. Keep credentials out of `NEXT_PUBLIC_*` and source control.

The renter demo serves eight fictional listings bundled with the app when Vercel exposes its `VERCEL=1` system variable. `GET /api/renter/state` and `GET /api/renter/properties/[detail_ref]` read only that public snapshot. The demo uses no Atlas credentials or guest-session settings. Its `demo-` references identify sample listings only. Local MongoDB browsing still requires a guest session. `/ready` continues to check configuration for live integrations.

F03 local seed workflow is documented in [the seed guide](../seed/README.md). Run the local catalog dry run before applying to the confirmed loopback database. The DEV and DEMO seed commands default to offline plans. Cloud apply needs separate operator approval and the documented target confirmations. Future promotion requires release-owner approval, immutable checksummed catalog and asset bytes, private uploads before database attachment, and an independently authorized target. No image generation runs during seed deployment.

**Historical fixtures safety:** contacts, requests, viewings, shares and notifications in this version are synthetic dashboard examples. F03 must keep historical records read-only and exclude them from active booking, approval, identity linking, notification delivery and permission lookups. Default cloud seed imports catalog only (brokers, listings, areas, places, approved assets); use historical examples only in an isolated, explicitly labelled mock/demo fixture projection. For functional demos create fresh authorized requests. Do not make historical rows into active grants by rewriting dates.

Run `npm run verify && npm run test:smoke && npm run test:smoke -- --vercel-demo` locally before deploying. On the deployed demo, check `/health` and `/api/renter/state`. Check `/ready` before testing the signed provider webhook with the approved test sender. Keep Preview credentials separate from Production.

## WhatsApp worker scheduling

Vercel Cron is not configured. Create a cron-job.org job that runs every minute against `https://realestateaipoc.vercel.app/api/cron/whatsapp` using `GET` and this header: `Authorization: Bearer <CRON_SECRET>`. Use the exact Vercel `CRON_SECRET` value; do not put it in the URL. A successful response contains `ok: true`, plus `processed` and `sent` counts.
