#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 24 is required" >&2
  exit 1
fi
node_major="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$node_major" != "24" ]; then
  echo "Node.js 24 is required (found $(node -v))" >&2
  exit 1
fi

npm ci
if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "Created .env.local from .env.example; fill required values before starting the API."
fi
npm run prework:validate
npm run seed:validate
echo "Setup complete. Start Mongo with 'docker compose up -d mongo', then run 'npm run dev'."
