// TS models mirror backend DTOs 1:1. When the API gets OpenAPI DTOs, generate these instead of hand-writing.
export type HealthStatus = 'Healthy' | 'Degraded' | 'Unhealthy'

export interface HealthResult {
  readonly status: HealthStatus
  readonly checkedAt: string // ISO-8601 UTC
}
