const months = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]

function parseDate(value: string): { year: number; month: number | null } | null {
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = match[2] ? Number(match[2]) : null
  if (year === 0 || (month !== null && (month < 1 || month > 12))) return null
  return { year, month }
}

export function isValidDate(value: string): boolean {
  return value === '' || parseDate(value) !== null
}

export function formatDate(value: string): string {
  const date = parseDate(value)
  if (!date) return ''
  return date.month === null ? value : `${months[date.month - 1]} ${value.slice(0, 4)}`
}

export function formatPeriod(startDate: string, endDate: string, current = false): string {
  const start = formatDate(startDate)
  const end = current ? "aujourd'hui" : formatDate(endDate)
  if (start && start === end) return start
  return [start, end].filter(Boolean).join(' – ')
}

// Dans la même année, une année seule chevauche tous les mois : ce résultat ne convient pas au tri.
// Une date vide ou invalide précède les dates valides ; la validation doit les traiter séparément.
export function compareDates(a: string, b: string): number {
  const first = parseDate(a)
  const second = parseDate(b)
  if (!first || !second) return first ? 1 : second ? -1 : 0
  if (first.year !== second.year) return first.year - second.year
  if (first.month === null || second.month === null) return 0
  return first.month - second.month
}
