import { compareDates, isValidDate } from '../model/dates'
import type { Block, EducationItem, ExperienceItem } from '../model/types'

export function invalidPeriod(item: ExperienceItem | EducationItem): boolean {
  if (!isValidDate(item.startDate) || !isValidDate(item.endDate)) return true
  if ('current' in item && item.current) return false
  return Boolean(item.startDate && item.endDate && compareDates(item.endDate, item.startDate) < 0)
}

export function blockHasInvalidPeriod(block: Block): boolean {
  return (block.type === 'experience' || block.type === 'volunteer' || block.type === 'education' || block.type === 'certificates')
    && block.items.some(invalidPeriod)
}
