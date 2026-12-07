// Typed client for the AjoRing API. One place that knows the wire format:
// the base URL, the JSON shape, and how the backend reports errors (RFC 9457
// ProblemDetail with a stable `code`). UI code calls these functions, never fetch.

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
}

export interface UserResponse {
  id: number;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  createdAt: string;
}

/** Mirrors the backend error body. UI switches on `code`, never on `detail`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly errors?: Record<string, string>;

  constructor(status: number, code: string, detail: string, errors?: Record<string, string>) {
    super(detail || code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.errors = errors;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  accessToken?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, accessToken } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Is the API running?");
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.code ?? "UNKNOWN",
      data?.detail ?? response.statusText,
      data?.errors,
    );
  }
  return data as T;
}

export const authApi = {
  register: (email: string, password: string, phone?: string) =>
    request<UserResponse>("/auth/register", {
      method: "POST",
      body: { email, password, phone: phone || undefined },
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", { method: "POST", body: { email, password } }),

  refresh: (refreshToken: string) =>
    request<TokenResponse>("/auth/refresh", { method: "POST", body: { refreshToken } }),

  logout: (refreshToken: string) =>
    request<void>("/auth/logout", { method: "POST", body: { refreshToken } }),

  me: (accessToken: string) => request<UserResponse>("/auth/me", { accessToken }),

  changePassword: (accessToken: string, currentPassword: string, newPassword: string) =>
    request<void>("/auth/change-password", {
      method: "POST",
      accessToken,
      body: { currentPassword, newPassword },
    }),
};
