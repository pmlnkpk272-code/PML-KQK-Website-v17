/** Small fetch wrapper for the site's own API (same origin, JSON, cookies). */

export class ApiError extends Error {
  constructor(public status: number, message: string, public data: Record<string, unknown> = {}) {
    super(message);
  }
  get fieldErrors() {
    return (this.data.errors as Record<string, string> | undefined) ?? {};
  }
}

const EVENT_SIGNED_OUT = "pmlkqk:signed-out";
export const onSignedOut = (fn: () => void) => {
  window.addEventListener(EVENT_SIGNED_OUT, fn);
  return () => window.removeEventListener(EVENT_SIGNED_OUT, fn);
};

async function call<T>(method: string, url: string, body?: unknown, opts: { keepalive?: boolean; quiet?: boolean } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      keepalive: opts.keepalive,
      headers: { "x-pmlkqk": "1", ...(body !== undefined ? { "content-type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "No connection to the server. Check your internet connection and try again.");
  }
  let data: Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && data.signedOut && typeof window !== "undefined") window.dispatchEvent(new Event(EVENT_SIGNED_OUT));
    throw new ApiError(res.status, (data.error as string) || `Request failed (${res.status}).`, data);
  }
  return data as T;
}

export const api = {
  get: <T>(url: string) => call<T>("GET", url),
  post: <T>(url: string, body?: unknown, opts?: { keepalive?: boolean; quiet?: boolean }) => call<T>("POST", url, body ?? {}, opts),
  put: <T>(url: string, body: unknown) => call<T>("PUT", url, body),
  patch: <T>(url: string, body: unknown) => call<T>("PATCH", url, body),
  del: <T>(url: string) => call<T>("DELETE", url),
};
