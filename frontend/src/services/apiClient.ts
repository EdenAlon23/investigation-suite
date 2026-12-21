/**
 * The ONLY place that calls fetch(). Components never talk HTTP directly.
 * WHY: one choke point for base URL, bearer token, correlation id, error mapping and timeouts.
 */

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const API_BASE = '/api'
const DEFAULT_TIMEOUT_MS = 10_000

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(DEFAULT_TIMEOUT_MS)
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json', 'X-Correlation-Id': crypto.randomUUID() },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok) {
    // Never surface server error bodies verbatim in the UI (may leak internals).
    throw new ApiError(response.status, `Request failed (${response.status})`)
  }
  return (await response.json()) as T
}

export async function apiGetText(path: string, signal?: AbortSignal): Promise<string> {
  const timeout = AbortSignal.timeout(DEFAULT_TIMEOUT_MS)
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'same-origin',
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok) {
    throw new ApiError(response.status, `Request failed (${response.status})`)
  }
  return response.text()
}
