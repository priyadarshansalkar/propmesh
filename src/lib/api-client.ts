export function fetchApi(path: `/api/${string}`, init?: RequestInit): Promise<Response> {
  const base = "https://propmesh.invalid";
  const url = new URL(path, base);
  if (url.origin !== base || !url.pathname.startsWith("/api/") || url.hash) {
    throw new Error("Expected a same-origin API path");
  }
  return fetch(url.pathname + url.search, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
  });
}
