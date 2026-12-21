import { describe, expect, it } from 'vitest'
import { formatForDisplay } from './formatDate'

describe('formatForDisplay', () => {
  it('converts UTC to Israel time (UTC+2 in winter)', () => {
    expect(formatForDisplay('2026-12-21T10:00:00Z')).toContain('12:00:00')
  })
})
