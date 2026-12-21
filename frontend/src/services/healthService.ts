import type { HealthResult, HealthStatus } from '../models/health'
import { apiGetText } from './apiClient'

const KNOWN: readonly HealthStatus[] = ['Healthy', 'Degraded', 'Unhealthy']

export async function getApiHealth(signal?: AbortSignal): Promise<HealthResult> {
  const raw = (await apiGetText('/health/ready', signal)).trim()
  const status = KNOWN.find((s) => s === raw) ?? 'Unhealthy'
  return { status, checkedAt: new Date().toISOString() }
}
