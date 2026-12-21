const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// Mocks exist for development only. NODE_ENV is inlined at build time, so a production build drops the
// adapter and every fixture even if NEXT_PUBLIC_USE_MOCKS is set by mistake.
const MOCKS_ENABLED = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_USE_MOCKS === "1";

// Machine-readable extras the server may add to an error body (see ApiErrorBody in types/proposed.ts).
// The UI switches on these, never on `message`.
export type ApiErrorDetails = { code?: string; attemptsLeft?: number; retryAfterSeconds?: number };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details: ApiErrorDetails = {},
  ) {
    super(message);
  }
}

async function parseError(res: Response): Promise<{ message: string; details: ApiErrorDetails }> {
  try {
    const body: unknown = await res.json();
    if (body && typeof body === "object") {
      const record = body as Record<string, unknown>;
      const details: ApiErrorDetails = {};
      if (typeof record.code === "string") details.code = record.code;
      if (typeof record.attemptsLeft === "number") details.attemptsLeft = record.attemptsLeft;
      if (typeof record.retryAfterSeconds === "number") details.retryAfterSeconds = record.retryAfterSeconds;
      const message = record.message;
      if (Array.isArray(message)) return { message: message.join(", "), details };
      if (typeof message === "string") return { message, details };
      return { message: res.statusText || "Request failed", details };
    }
  } catch {
    // response wasn't JSON — fall through to statusText
  }
  return { message: res.statusText || "Request failed", details: {} };
}

async function errorFrom(res: Response): Promise<ApiError> {
  const { message, details } = await parseError(res);
  return new ApiError(res.status, message, details);
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  // Dev only: answer from typed fixtures. Routes with no fixture go to the real backend, so a finished
  // endpoint keeps working once its mock line is deleted (and before that, if no mock exists).
  if (MOCKS_ENABLED) {
    const { hasMock, mockRequest } = await import("@/mocks/adapter");
    const method = options.method ?? "GET";
    if (hasMock(method, path)) return mockRequest<T>(method, path, options.body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return undefined as T;
  if (!res.ok) throw await errorFrom(res);
  return res.json() as Promise<T>;
}

// A response that arrives as one JSON event per line (the AI chat). onEvent runs as each line lands.
// In mock mode the fixture returns its events up front and they are replayed with a short pause.
export async function apiStream<E>(
  path: string,
  options: { body: unknown; token?: string | null; signal?: AbortSignal; onEvent: (event: E) => void },
): Promise<void> {
  if (MOCKS_ENABLED) {
    const { hasMock, mockRequest } = await import("@/mocks/adapter");
    if (hasMock("POST", path)) {
      for (const event of (await mockRequest<{ events: E[] }>("POST", path, options.body)).events) {
        await new Promise((resolve) => setTimeout(resolve, 60));
        options.onEvent(event);
      }
      return;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) },
    body: JSON.stringify(options.body),
    signal: options.signal,
  });
  if (!res.ok) throw await errorFrom(res);
  if (!res.body) throw new ApiError(res.status, "The server sent no stream");

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    pending += value;
    const lines = pending.split("\n");
    pending = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) options.onEvent(JSON.parse(line) as E);
  }
  if (pending.trim()) options.onEvent(JSON.parse(pending) as E);
}

// Multipart upload — apiRequest always JSON-encodes its body, which can't
// carry a File. No Content-Type header here on purpose: the browser sets
// the multipart boundary itself when the body is a FormData.
export async function apiUpload<T>(path: string, file: File, token?: string | null): Promise<T> {
  if (MOCKS_ENABLED) {
    const { hasMock, mockRequest } = await import("@/mocks/adapter");
    if (hasMock("POST", path)) return mockRequest<T>("POST", path, { fileName: file.name, size: file.size });
  }
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: form,
  });
  if (!res.ok) throw await errorFrom(res);
  return res.json() as Promise<T>;
}

// Fetches a protected binary response (an uploaded lesson image/video) as a
// Blob so it can be handed to URL.createObjectURL — the endpoint requires a
// bearer token, which a plain <img>/<video> src can't attach on its own.
export async function apiFetchBlob(path: string, token?: string | null): Promise<Blob> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw await errorFrom(res);
  return res.blob();
}
