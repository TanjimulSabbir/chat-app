import type { ApiErrorBody } from "@/lib/types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://frontend-task-chatapp.onrender.com/api";

const REQUEST_TIMEOUT_MS = 15_000;

/** Error codes the app can branch on without string-matching messages. */
export type ApiErrorCode =
  | "VALIDATION_ERROR" // 400
  | "UNAUTHORIZED" // 401
  | "FORBIDDEN" // 403
  | "NOT_FOUND" // 404
  | "SERVER_ERROR" // 5xx
  | "NETWORK_ERROR" // fetch itself failed (offline, DNS, CORS…)
  | "TIMEOUT" // request took too long
  | "UNKNOWN_ERROR";

export class ApiError extends Error {
  code: ApiErrorCode;
  status: number;
  constructor(message: string, code: ApiErrorCode, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

function codeForStatus(status: number): ApiErrorCode {
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN_ERROR";
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return "That request wasn't valid. Double-check the details and try again.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You don't have permission to do that.";
    case 404:
      return "That couldn't be found. It may have been deleted.";
    default:
      return status >= 500
        ? "Something went wrong on our end. Please try again shortly."
        : `Request failed (${status}).`;
  }
}

/**
 * The spec doesn't pin down an error schema, so this tolerates the
 * documented `{ error: string, message?: string }` shape as well as a
 * couple of other conventional Express shapes (`{ error: { message } }`,
 * `{ message }`) instead of assuming one and printing "[object Object]"
 * when the live server disagrees.
 */
function extractErrorMessage(body: unknown, status: number): string {
  if (!body || typeof body !== "object") return defaultMessageForStatus(status);
  const errBody = body as ApiErrorBody;

  if (typeof errBody.error === "string" && errBody.error.trim()) return errBody.error;
  if (typeof errBody.error === "object" && errBody.error?.message) return errBody.error.message;
  if (typeof errBody.message === "string" && errBody.message.trim()) return errBody.message;

  return defaultMessageForStatus(status);
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

export async function apiFetch<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token, signal } = opts;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);
  // Let an external signal (e.g. React Query cancellation) abort too.
  signal?.addEventListener("abort", () => timeoutController.abort());

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: timeoutController.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The request timed out. Check your connection and try again.", "TIMEOUT", 0);
    }
    throw new ApiError(
      "Couldn't reach the server. Check your connection and try again.",
      "NETWORK_ERROR",
      0
    );
  }
  clearTimeout(timeoutId);

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  if (!res.ok) {
    throw new ApiError(extractErrorMessage(data, res.status), codeForStatus(res.status), res.status);
  }

  return data as T;
}

export { BASE_URL as API_BASE_URL };
