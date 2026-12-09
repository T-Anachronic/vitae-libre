export function formatCvDate(value: string, now = new Date()): string {
  const date = new Date(value)
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (day(date) === day(now)) return `aujourd'hui, ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  if (day(date) === day(yesterday)) return 'hier'
  return date.toLocaleDateString('fr-FR')
}

export function formatBackupDate(value: unknown, now = new Date()): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return 'jamais'
  const date = new Date(value)
  const sameDay = date.toDateString() === now.toDateString()
  if (sameDay) return `aujourd'hui à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  return `le ${date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
}

export function backupIsStale(value: unknown, now = new Date()): boolean {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return true
  return now.getTime() - Date.parse(value) > 14 * 24 * 60 * 60 * 1000
}
