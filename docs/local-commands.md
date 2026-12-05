# Local setup and test commands

Run from the repository root with Node 24.

```bash
npm run setup:local
docker compose up -d mongo
npm run seed:local -- --dry-run
npm run dev
```

Next.js loads `.env.local` from the repository root. Set `APP_ALLOWED_ORIGINS=http://localhost:3000` for local guest sessions if your existing file lists the old portal ports. Renter, agent, API, health checks, and WhatsApp share port 3000. See the [Vercel deployment guide](deployment.md).

Validation and tests:

```bash
npm run test:api
npm run verify
npm run test:smoke
npm run seed:test
npm run check
```

`verify` builds and checks the unified app and shared contracts. `test:smoke` starts that production build on loopback port 3199 with synthetic configuration. It checks both portals, a property detail page, CSS and images, API responses, and the WhatsApp verification route. Use `npm start` to serve the production build on port 3000.

`check` runs prework validation, seed validation/tests, typechecks, and lint.

## Safely removing a local test user

The command refuses production environments and requires an explicit confirmation token. It defaults to the `users` collection and deletes only the selected `_id` or `waId` documents:

```bash
NODE_ENV=development MONGODB_URI="mongodb://127.0.0.1:27017/" MONGODB_DB="propmesh_local" \
  npm run mongo:unset -- --user-id "<synthetic-user-id>" --confirm DELETE

NODE_ENV=development MONGODB_URI="mongodb://127.0.0.1:27017/" MONGODB_DB="propmesh_local" \
  npm run mongo:unset -- --wa-id "<synthetic-wa-id>" --confirm DELETE
```

Use `--collection <name>` only when you have verified the target collection. The script prints only the collection and deletion count; it does not print connection strings or document contents.
