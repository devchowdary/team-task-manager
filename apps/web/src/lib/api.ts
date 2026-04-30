export type ApiError = {
  error: string;
  message: string;
  details?: unknown;
};

const TOKEN_KEY = "ttm_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (!token) localStorage.removeItem(TOKEN_KEY);
  else localStorage.setItem(TOKEN_KEY, token);
}

function apiBaseUrl() {
  // Vite: set VITE_API_URL for dev; Railway: serve from same origin
  return import.meta.env.VITE_API_URL ?? "";
}

export async function api<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");

  const token = getToken();
  if (token) headers.set("authorization", `Bearer ${token}`);

  let body = init.body;
  if (init.json !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(init.json);
  }

  const res = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers,
    body,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const err: ApiError =
      data && typeof data === "object" ? data : { error: "UnknownError", message: "Request failed" };
    throw err;
  }

  return data as T;
}

