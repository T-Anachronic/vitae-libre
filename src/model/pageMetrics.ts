import { templates } from './templates'
import type { PageCapacity } from './pagination'
import type { CvLayout, TemplateId, ZoneId } from './types'

// Feuille A4 à taille réelle, en pixels CSS
export const PAGE_WIDTH = 794
export const PAGE_HEIGHT = 1123
export const ZONE_PAD_TOP = 28
export const ZONE_PAD_BOTTOM = 40
const ZONE_BORDER = 2

export function hasHeader(templateId: TemplateId): boolean {
  return templates[templateId].zones.some((zone) => zone.id === 'header')
}

// Largeur de chaque zone, en pourcentage de la page
export function zoneWidthPercents(templateId: TemplateId, layout: CvLayout): Partial<Record<ZoneId, number>> {
  const zones = templates[templateId].zones
  const columns = zones.filter((zone) => zone.id !== 'header')
  const result: Partial<Record<ZoneId, number>> = {}
  for (const zone of zones) {
    if (zone.id === 'header' || columns.length === 1) result[zone.id] = 100
    else result[zone.id] = zone.id === columns[0].id ? layout.columnSplit : 100 - layout.columnSplit
  }
  return result
}

// Hauteur utile (sans bordure ni marges internes) de chaque zone, page 1 puis pages suivantes
export function pageCapacity(templateId: TemplateId, layout: CvLayout): PageCapacity {
  const inner = (height: number) => height - ZONE_BORDER - ZONE_PAD_TOP - ZONE_PAD_BOTTOM
  const headerHeight = hasHeader(templateId) ? PAGE_HEIGHT * layout.headerHeight / 100 : 0
  const first: PageCapacity['first'] = {}
  const next: PageCapacity['next'] = {}
  for (const zone of templates[templateId].zones) {
    if (zone.id === 'header') first.header = inner(headerHeight)
    else {
      first[zone.id] = inner(PAGE_HEIGHT - headerHeight)
      next[zone.id] = inner(PAGE_HEIGHT)
    }
  }
  return { first, next }
}
