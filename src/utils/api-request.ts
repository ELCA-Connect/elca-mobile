// Request rules for the Spring Boot API, from sections 6 and 7 of
// docs/ELCA_Connect_Frontend_API_Integration_Guide.docx.
// Pure on purpose (no React Native or `@/` imports): scripts/check-api-request.mjs runs it in Node.

export type ApiFieldError = { field: string; code: string; message: string };

type Envelope = {
  success?: boolean;
  code?: string;
  data?: unknown;
  errors?: ApiFieldError[];
  traceId?: string;
};

export type ApiInit = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> };

/** Standard Blob parts work with SDK58 fetch; URI dictionaries do not. */
export function multipartForm(data: unknown, files: { field: string; blob: Blob; name: string }[]) {
  const form = new FormData();
  if (data !== undefined) form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  for (const file of files) form.append(file.field, file.blob, file.name);
  return form;
}

export type SessionDeps = {
  /** The current access token. May refresh first when none is in memory. */
  getAccessToken: () => Promise<string>;
  /** Trades the refresh token for a new access token. Rejects when that is not possible. */
  refresh: () => Promise<string>;
  signOut: () => Promise<void>;
};

const MESSAGES: Record<number, string> = {
  400: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền truy cập.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Dữ liệu vừa thay đổi. Vui lòng tải lại rồi thử lại.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
};

export class ApiError extends Error {
  status: number;
  code?: string;
  /** Per-field validation errors of a 400, to show under the matching inputs. */
  errors: ApiFieldError[];
  /** The backend's log id for this request. */
  traceId?: string;

  constructor(status: number, body: Envelope) {
    // Unexpected errors carry the trace id, so a user can pass it on for a log lookup.
    const trace = body.traceId ? ` (mã lỗi: ${body.traceId})` : '';
    super(MESSAGES[status] ?? `Có lỗi xảy ra. Vui lòng thử lại.${trace}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.errors = body.errors ?? [];
    this.traceId = body.traceId;
  }
}

/** The text to show for a failed call: ApiError's own message, or a fallback for a network failure. */
export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Không kết nối được. Vui lòng thử lại.';
}

/**
 * `?a=1&sort=x&sort=y` from an object. Skips undefined values; an array repeats the key, the way
 * Spring reads `sort`. Hand-rolled because React Native's URLSearchParams is incomplete.
 */
export function query(params: Record<string, string | number | boolean | string[] | undefined>) {
  const pairs = Object.entries(params).flatMap(([key, value]) =>
    value === undefined ? [] : [value].flat().map((item) => [key, String(item)]),
  );
  if (pairs.length === 0) return '';
  return `?${pairs.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&')}`;
}

/** Returns `data` from the `{ success, code, message, data, errors, traceId }` envelope, or throws ApiError. */
export async function unwrap<T>(response: Response): Promise<T> {
  // An error page from a proxy is not JSON, but its status is still usable.
  const body: Envelope = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new ApiError(response.status, body);
  return body.data as T;
}

/**
 * Sends a request with the bearer token. A 401 causes exactly one refresh and one retry, and
 * clears the session when the retry is rejected too. A 403 is a missing permission, so it is
 * returned as it is.
 */
export async function authorizedFetch(
  deps: SessionDeps,
  fetcher: typeof fetch,
  url: string,
  init: ApiInit = {},
): Promise<Response> {
  const send = (token: string) =>
    fetcher(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });

  const response = await send(await deps.getAccessToken());
  if (response.status !== 401) return response;

  const retried = await send(await deps.refresh());
  if (retried.status === 401) await deps.signOut();
  return retried;
}
