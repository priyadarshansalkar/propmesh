# Local setup and test commands

Run from the repository root with Node 24.

```bash
npm run setup:local
cp .env.example .env.local   # only if you need to recreate it
docker compose up -d mongo
npm run seed:local -- --dry-run
npm run dev
```

Validation and tests:

```bash
npm run test:api
npm run seed:test
npm run check
```

`check` runs prework validation, seed validation/tests, workspace typechecks, and lint. It does not contact OpenAI, WhatsApp, or paid services.

## Safely removing a local test user

The command refuses production environments and requires an explicit confirmation token. It defaults to the `users` collection and deletes only the selected `_id` or `waId` documents:

```bash
NODE_ENV=development MONGODB_URI="mongodb://127.0.0.1:27017/" MONGODB_DB="propmesh_local" \
  npm run mongo:unset -- --user-id "<synthetic-user-id>" --confirm DELETE

NODE_ENV=development MONGODB_URI="mongodb://127.0.0.1:27017/" MONGODB_DB="propmesh_local" \
  npm run mongo:unset -- --wa-id "<synthetic-wa-id>" --confirm DELETE
```

Use `--collection <name>` only when you have verified the target collection. The script prints only the collection and deletion count; it does not print connection strings or document contents.
