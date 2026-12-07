export function formatCvDate(value: string, now = new Date()): string {
  const date = new Date(value)
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (day(date) === day(now)) return `aujourd'hui, ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
  if (day(date) === day(yesterday)) return 'hier'
  return date.toLocaleDateString('fr-FR')
}
