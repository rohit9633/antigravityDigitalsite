export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {})
  };

  const resp = await fetch(url, {
    ...options,
    headers,
    credentials: 'include'
  });

  const contentType = resp.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await resp.json() : {};

  if (!resp.ok) {
    throw new ApiError(
      String((data as Record<string, unknown>)?.error || (data as Record<string, unknown>)?.message || `HTTP ${resp.status}`),
      resp.status,
      data as Record<string, unknown>
    );
  }
  return data as T;
}
