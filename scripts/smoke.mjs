import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";

// The smoke process uses isolated settings and never contacts live services.
const origin = "http://127.0.0.1:3199";
const vercelDemo = process.argv.includes("--vercel-demo");
const require = createRequire(import.meta.url);
const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", "3199"], {
  cwd: new URL("../", import.meta.url),
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: "1",
    APP_ENV: vercelDemo ? "demo" : "local",
    VERCEL: vercelDemo ? "1" : "0",
    APP_ALLOWED_ORIGINS: vercelDemo ? "" : origin,
    SESSION_SECRET: vercelDemo ? "" : "synthetic-smoke-test-secret-not-for-deployment",
    DEFAULT_AGENT_ID: vercelDemo ? "" : "brk_07",
    MONGODB_URI: "",
    MONGODB_DB: "",
    OPENAI_API_KEY: "",
    WHATSAPP_TOKEN: "synthetic-smoke-token",
    WHATSAPP_APP_SECRET: "synthetic-smoke-app-secret",
    WHATSAPP_PHONE_NUMBER_ID: "123456789",
    WHATSAPP_API_VERSION: "v21.0",
    WEBHOOK_VERIFY_TOKEN: "synthetic-smoke-verify-token",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

const stopped = once(server, "exit");
const started = new Promise((resolve, reject) => {
  let output = "";
  server.stdout.on("data", (chunk) => {
    output += chunk;
    if (output.includes("Ready in")) resolve();
  });
  server.on("error", reject);
  stopped.then(([code]) => reject(new Error(`Next exited before startup (code ${code})`)));
});
server.stderr.pipe(process.stderr);

async function request(path, status, options) {
  const response = await fetch(origin + path, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  });
  assert.equal(response.status, status, path);
  return response;
}

const postJson = (body, headers = {}) => ({
  method: "POST",
  body,
  headers: { "Content-Type": "application/json", ...headers },
});

const startupTimeout = new AbortController();
try {
  await Promise.race([
    started,
    delay(15_000, undefined, { signal: startupTimeout.signal }).then(() => { throw new Error("Next startup timed out"); }),
  ]);
  const home = await (await request("/", 200)).text();
  assert.match(home, /PropMesh \| Renter portal/);
  const stylesheets = [...home.matchAll(/href="([^"]+\.css)"[^>]*rel="stylesheet"|rel="stylesheet"[^>]*href="([^"]+\.css)"/g)]
    .map((match) => match[1] ?? match[2]);
  const css = await Promise.all(stylesheets.map(async (path) => (await request(path, 200)).text()));
  assert.match(css.join("\n"), /\.rental-home/);
  assert.match(await (await request("/agent", 200)).text(), /Agent console/);
  await request("/properties/detail_smoke", 200);
  const image = await request("/renter/hero.jpg", 200);
  assert.match(image.headers.get("content-type") ?? "", /^image\/jpeg/);
  await image.body?.cancel();

  assert.deepEqual(await (await request("/health", 200)).json(), { status: "ok" });
  const readiness = await (await request("/ready", 503)).json();
  assert.ok(readiness.configuration.includes("MONGODB_URI"));
  if (vercelDemo) {
    const state = await request("/api/renter/state", 200);
    assert.equal(state.headers.has("set-cookie"), false);
    const { cards } = await state.json();
    assert.ok(cards.length > 0);
    const [card] = cards;
    const detail = await (await request(`/api/renter/properties/${card.detail_ref}`, 200)).json();
    assert.deepEqual(detail.card, card);
    assert.equal(detail.address, null);
    assert.deepEqual(detail.card.photo_refs, []);
    await request("/api/renter/properties/detail_smoke", 404);
    await request("/api/auth/guest/session", 503, postJson("{}", { Origin: origin }));
  } else {
    for (const path of ["/api/renter/state", "/api/renter/properties/detail_smoke"]) {
      const response = await request(path, 401);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal((await response.json()).code, "unauthenticated");
    }
    await request("/api/auth/guest/session", 403, postJson("{}", { Origin: "https://untrusted.invalid" }));
    const session = await request("/api/auth/guest/session", 200, postJson("{}", { Origin: origin }));
    assert.match(session.headers.get("set-cookie") ?? "", /propmesh_guest=.*; HttpOnly; SameSite=Lax/);
  }
  await request("/api/chat/message", 400, postJson("{}"));

  const challenge = await request("/webhook/wa?hub.mode=subscribe&hub.verify_token=synthetic-smoke-verify-token&hub.challenge=smoke", 200);
  assert.equal(await challenge.text(), "smoke");
  console.log("Production HTTP smoke passed for both portals, property details, CSS, images, API routes and WhatsApp verification.");
  if (vercelDemo) console.log("Vercel demo catalog passed with no database or guest credentials.");
} finally {
  startupTimeout.abort();
  if (server.exitCode === null && server.signalCode === null) {
    server.kill();
    await stopped;
  }
}
