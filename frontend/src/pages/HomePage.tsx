import { useEffect, useState } from 'react'
import { StatusBadge } from '../components/StatusBadge'
import type { HealthStatus } from '../models/health'
import { getApiHealth } from '../services/healthService'

export function HomePage() {
  const [status, setStatus] = useState<HealthStatus | 'Checking'>('Checking')

  useEffect(() => {
    const controller = new AbortController()
    getApiHealth(controller.signal)
      .then((result) => setStatus(result.status))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('Unhealthy')
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="page">
      <h1>Investigation Suite</h1>
      <p className="muted">Groundwork build. Synthetic data only.</p>
      <section className="card" aria-labelledby="api-health">
        <h2 id="api-health">API status</h2>
        <StatusBadge status={status} />
      </section>
    </main>
  )
}
