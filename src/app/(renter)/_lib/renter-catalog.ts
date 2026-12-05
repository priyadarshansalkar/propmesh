"use client";

import { useEffect, useState } from "react";
import { routes } from "@propmesh/contracts/routes";
import { fetchApi } from "@/lib/api-client";
import type { z } from "zod";

type CatalogRoute = "renterState" | "renterDetail";
type CatalogResult<K extends CatalogRoute> =
  | { kind: "loading" | "unavailable" | "not-found" }
  | { kind: "ready"; data: z.output<(typeof routes)[K]["response"]> };

let bootstrap: Promise<void> | undefined;

function startGuest() {
  bootstrap ??= fetchApi(routes.guestSession.path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  }).then(async (response) => {
    if (!response.ok) throw new Error("Guest session unavailable");
    routes.guestSession.response.parse(await response.json());
  }).finally(() => { bootstrap = undefined; });
  return bootstrap;
}

export function useRenterCatalog<K extends CatalogRoute>(route: K, path: `/api/${string}`) {
  const [result, setResult] = useState<{ path: string; value: CatalogResult<K> }>();
  useEffect(() => {
    const controller = new AbortController();
    const fetchCatalog = () => fetchApi(path, { signal: controller.signal });
    const publish = (value: CatalogResult<K>) => {
      if (!controller.signal.aborted) setResult({ path, value });
    };
    async function load() {
      let response = await fetchCatalog();
      if (response.status === 401) {
        await startGuest();
        response = await fetchCatalog();
      }
      if (response.status === 404) return publish({ kind: "not-found" });
      if (!response.ok) return publish({ kind: "unavailable" });
      const data = routes[route].response.parse(await response.json()) as z.output<(typeof routes)[K]["response"]>;
      publish({ kind: "ready", data });
    }
    void load().catch(() => publish({ kind: "unavailable" }));
    return () => controller.abort();
  }, [route, path]);
  return result?.path === path ? result.value : { kind: "loading" } as const;
}
