import type { CvLanguage } from './types'

function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(0, 0, 0, 0)
  return date
}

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

export function formatDate(value: string, language: CvLanguage = 'fr'): string {
  const date = parseDate(value)
  if (!date) return ''
  return date.month === null ? value : new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', {
    month: language === 'fr' ? 'long' : 'short', year: 'numeric', timeZone: 'UTC',
  }).format(utcDate(date.year, date.month, 1))
}

export function formatPeriod(startDate: string, endDate: string, current = false, language: CvLanguage = 'fr'): string {
  const start = formatDate(startDate, language)
  if (current) return start ? `${language === 'fr' ? 'depuis' : 'Since'} ${start}` : language === 'fr' ? "aujourd'hui" : 'Present'
  const end = formatDate(endDate, language)
  if (start && start === end) return start
  return [start, end].filter(Boolean).join(language === 'fr' ? ' à ' : ' to ')
}

export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return false
  const date = utcDate(year, month, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function isValidBirthAge(value: string): boolean {
  // Le préfixe distingue un âge choisi des anciennes valeurs en texte libre.
  if (!value.startsWith('age:')) return true
  const age = value.slice(4)
  return /^\d{2}$/.test(age) && Number(age) >= 16 && Number(age) <= 99
}

export function formatBirthDate(value: string, language: CvLanguage): string {
  if (value.startsWith('age:') && isValidBirthAge(value)) {
    return `${value.slice(4)} ${language === 'fr' ? 'ans' : 'years old'}`
  }
  if (!isValidIsoDate(value)) return value
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(utcDate(year, month, day))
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
