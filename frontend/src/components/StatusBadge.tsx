import type { HealthStatus } from '../models/health'

interface StatusBadgeProps {
  readonly status: HealthStatus | 'Checking'
}

/** Pure presentational component: props in, markup out. No fetching, no state. */
export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`badge badge--${status.toLowerCase()}`} role="status" aria-live="polite">
      {status}
    </span>
  )
}
