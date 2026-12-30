const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code = "API_ERROR", details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("ff_access_token");
}

export function setStoredTokens(accessToken: string, refreshToken?: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("ff_access_token", accessToken);
  if (refreshToken) {
    localStorage.setItem("ff_refresh_token", refreshToken);
  }
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("ff_access_token");
  localStorage.removeItem("ff_refresh_token");
}

let refreshing: Promise<boolean> | null = null;

async function doRefresh(staleRefreshToken: string): Promise<boolean> {
  const current = localStorage.getItem("ff_refresh_token");
  if (!current) return false;
  // Another tab already rotated the token while we waited
  if (current !== staleRefreshToken) return true;

  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: current }),
  });
  if (!res.ok) {
    if (res.status === 401) {
      clearStoredTokens();
      // Otherwise the screen keeps looking signed in
      window.dispatchEvent(new Event("ff-session-expired"));
    }
    return false;
  }
  const json = await res.json();
  setStoredTokens(json.data.accessToken, json.data.refreshToken);
  return true;
}

/** Runs one refresh at a time, across tabs where the browser supports locks. */
function refreshSession(): Promise<boolean> {
  const stale = typeof window === "undefined" ? null : localStorage.getItem("ff_refresh_token");
  if (!stale) return Promise.resolve(false);
  refreshing ??= (async () => {
    try {
      return navigator.locks
        ? await navigator.locks.request("ff-token-refresh", () => doRefresh(stale))
        : await doRefresh(stale);
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

export function alertError(err: unknown): void {
  window.alert(err instanceof Error ? err.message : "Something went wrong");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, headers, ...rest } = options;
  const send = () => {
    const token = !skipAuth ? getStoredToken() : null;
    return fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  };

  const hadToken = !skipAuth && Boolean(getStoredToken());
  let res = await send();
  // The access token only lasts 15 minutes: renew it once and retry
  if (res.status === 401 && hadToken && (await refreshSession())) {
    res = await send();
  }

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const field = Object.entries(
      (json?.error?.details ?? {}) as Record<string, unknown>
    ).find(([, v]) => Array.isArray(v));
    const errMsg =
      (json?.error?.message || json?.message || "Request failed") +
      (field ? ` (${field[0]}: ${(field[1] as string[])[0]})` : "");
    const errCode = json?.error?.code || "REQUEST_FAILED";
    throw new ApiError(errMsg, res.status, errCode, json?.error?.details);
  }

  return json.data as T;
}

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`;
}

export function formatDhakaDate(dateStr: string | Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(dateStr));
}
