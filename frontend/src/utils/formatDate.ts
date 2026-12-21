/** Investigators work in Israel time, but storage is always UTC. Convert only at the edge (display). */
export function formatForDisplay(isoUtc: string, timeZone = 'Asia/Jerusalem'): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone,
  }).format(new Date(isoUtc))
}
