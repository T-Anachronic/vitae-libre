import { isFirstPageOnly, templateZones } from './templates'
import type { Template } from './templates'
import type { PageCapacity } from './pagination'
import type { CvLayout, TemplateId, ZoneId } from './types'
import { templates } from './templates'

// Feuille A4 à taille réelle, en pixels CSS
export const PAGE_WIDTH = 794
export const PAGE_HEIGHT = 1123
export const ZONE_PAD_TOP = 22
export const ZONE_PAD_BOTTOM = 24
// Les bandes (bandeau, haut, bas, pied) ont des marges internes plus fines : elles sont peu hautes
export const BAND_PAD_TOP = 12
export const BAND_PAD_BOTTOM = 12
const ZONE_BORDER = 2

export type PageGrid = {
  gridTemplateColumns: string
  gridTemplateRows: string
  gridTemplateAreas: string
}

function splitColumns(template: Template, layout: CvLayout): string {
  if (template.columns === 'one' && !template.bottomSplit) return '100%'
  if (template.columns === 'two') return `${layout.columnSplit}% ${100 - layout.columnSplit}%`
  return `${layout.columnSplit}% ${100 - layout.columnSplit}%`
}

function columnArea(template: Template): string {
  if (template.columns === 'one') return template.bottomSplit ? 'main main' : 'main'
  if (template.columns === 'two') return 'col1 col2'
  return template.columns === 'side-left' ? 'side main' : 'main side'
}

function bandRows(template: Template, layout: CvLayout): { zone: ZoneId; height: number }[] {
  return [
    ...(template.banner ? [{ zone: 'header' as const, height: layout.headerHeight }] : []),
    ...(template.top ? [{ zone: 'top' as const, height: layout.topHeight }] : []),
    ...(template.bottom ? [{ zone: 'bottom' as const, height: layout.bottomHeight }] : []),
    ...(template.footer ? [{ zone: 'footer' as const, height: layout.footerHeight }] : []),
  ]
}

export function pageGrid(template: Template, layout: CvLayout, pageIndex: number): PageGrid {
  const gridTemplateColumns = splitColumns(template, layout)
  const count = template.columns === 'one' && !template.bottomSplit ? 1 : 2
  if (pageIndex > 0) {
    const area = columnArea(template)
    return {
      gridTemplateColumns,
      gridTemplateRows: '100%',
      gridTemplateAreas: count === 1 ? '"main"' : `"${area}"`,
    }
  }
  const bands = bandRows(template, layout)
  const fullHeight = bands.reduce((sum, band) => sum + band.height, 0)
  const columnHeight = Math.max(0, 100 - fullHeight)
  const rows: string[] = []
  const areas: string[] = []
  if (template.sideFullHeight && template.columns !== 'one') {
    for (const band of bands.filter((item) => item.zone === 'header' || item.zone === 'top')) {
      rows.push(`${band.height}%`)
      areas.push(`"${template.columns === 'side-left' ? 'side' : band.zone} ${template.columns === 'side-left' ? band.zone : 'side'}"`)
    }
    rows.push(`${Math.max(0, 100 - bands.reduce((sum, band) => sum + band.height, 0))}fr`)
    areas.push(`"${columnArea(template)}"`)
    for (const band of bands.filter((item) => item.zone === 'bottom' || item.zone === 'footer')) {
      rows.push(`${band.height}%`)
      areas.push(`"${template.columns === 'side-left' ? 'side' : band.zone} ${template.columns === 'side-left' ? band.zone : 'side'}"`)
    }
  } else {
    const before = bands.filter((band) => band.zone === 'header' || band.zone === 'top')
    const after = bands.filter((band) => band.zone === 'bottom' || band.zone === 'footer')
    for (const band of before) {
      rows.push(`${band.height}%`)
      areas.push(`"${count === 1 ? band.zone : `${band.zone} ${band.zone}`}"`)
    }
    rows.push(`${columnHeight}%`)
    areas.push(`"${columnArea(template)}"`)
    for (const band of after) {
      rows.push(`${band.height}%`)
      const split = band.zone === 'bottom' && template.bottomSplit
      areas.push(`"${count === 1 ? band.zone : split ? 'bottom bottom2' : `${band.zone} ${band.zone}`}"`)
    }
  }
  return { gridTemplateColumns, gridTemplateRows: rows.join(' '), gridTemplateAreas: areas.join(' ') }
}

export type BandBox = { top: number; bottom: number; left: number; right: number }

// Position de chaque bande sur la page 1, en % de la page (haut, bas, gauche, droite)
export function bandBoxes(template: Template, layout: CvLayout): Partial<Record<ZoneId, BandBox>> {
  const narrowLeft = template.columns === 'side-left'
  const left = template.sideFullHeight && narrowLeft ? layout.columnSplit : 0
  const right = template.sideFullHeight && template.columns === 'side-right' ? layout.columnSplit : 100
  const result: Partial<Record<ZoneId, BandBox>> = {}
  let y = 0
  if (template.banner) { result.header = { top: y, bottom: y + layout.headerHeight, left, right }; y += layout.headerHeight }
  if (template.top) { result.top = { top: y, bottom: y + layout.topHeight, left, right } }
  let end = 100
  if (template.footer) { result.footer = { top: end - layout.footerHeight, bottom: end, left, right }; end -= layout.footerHeight }
  if (template.bottom) { result.bottom = { top: end - layout.bottomHeight, bottom: end, left, right } }
  return result
}

export function zoneWidthPercents(templateId: TemplateId, layout: CvLayout): Partial<Record<ZoneId, number>> {
  const template = templates[templateId]
  const result: Partial<Record<ZoneId, number>> = {}
  for (const zone of templateZones(template)) {
    // Avec une colonne étroite pleine hauteur, les bandes n'occupent que la grande colonne
    if (zone.id === 'bottom' && template.bottomSplit) result[zone.id] = layout.columnSplit
    else if (zone.id === 'bottom2') result[zone.id] = 100 - layout.columnSplit
    else if (zone.width === 'full' && template.sideFullHeight && template.columns !== 'one') {
      result[zone.id] = template.columns === 'side-left' ? 100 - layout.columnSplit : layout.columnSplit
    } else if (zone.width === 'full') result[zone.id] = 100
    else if (zone.id === 'col1' || zone.id === 'side' && template.columns === 'side-left' ||
      zone.id === 'main' && template.columns === 'side-right') result[zone.id] = layout.columnSplit
    else result[zone.id] = 100 - layout.columnSplit
  }
  return result
}

// Hauteur utile (sans bordure ni marges internes) de chaque zone, page 1 puis pages suivantes
export function pageCapacity(templateId: TemplateId, layout: CvLayout): PageCapacity {
  const inner = (height: number) => height - ZONE_BORDER - ZONE_PAD_TOP - ZONE_PAD_BOTTOM
  const innerBand = (height: number) => height - ZONE_BORDER - BAND_PAD_TOP - BAND_PAD_BOTTOM
  const template = templates[templateId]
  const bands = bandRows(template, layout)
  const first: PageCapacity['first'] = {}
  const next: PageCapacity['next'] = {}
  const columnHeight = Math.max(0, 100 - bands.reduce((sum, band) => sum + band.height, 0))
  for (const zone of templateZones(template)) {
    const band = zone.id === 'bottom2' ? 'bottom' : zone.id
    if (isFirstPageOnly(zone.id)) first[zone.id] = innerBand(PAGE_HEIGHT * (bands.find((item) => item.zone === band)?.height ?? 0) / 100)
    else {
      first[zone.id] = inner(PAGE_HEIGHT * (template.sideFullHeight && zone.id === 'side' ? 100 : columnHeight) / 100)
      next[zone.id] = inner(PAGE_HEIGHT)
    }
  }
  return { first, next }
}

const bandAxis: [ZoneId, 'headerHeight' | 'topHeight' | 'bottomHeight' | 'footerHeight', 'banner' | 'top' | 'bottom' | 'footer'][] = [
  ['header', 'headerHeight', 'banner'], ['top', 'topHeight', 'top'], ['bottom', 'bottomHeight', 'bottom'], ['footer', 'footerHeight', 'footer'],
]

// Hauteur minimale (en % de la page) d'une bande pour montrer tout son contenu, sans rien cacher
export function bandMinimums(templateId: TemplateId, contentPx: Partial<Record<ZoneId, number>>): Partial<Record<ZoneId, number>> {
  const template = templates[templateId]
  const result: Partial<Record<ZoneId, number>> = {}
  for (const [zone, , flag] of bandAxis) {
    if (!template[flag]) continue
    // Bas coupé en deux : la bande suit la plus haute des deux colonnes
    const content = Math.max(contentPx[zone] ?? 0, zone === 'bottom' ? contentPx.bottom2 ?? 0 : 0)
    // Au dixième de pourcent près : la bande colle au contenu, sans bande vide en dessous
    result[zone] = content > 0 ? Math.ceil((content + ZONE_BORDER + BAND_PAD_TOP + BAND_PAD_BOTTOM) / PAGE_HEIGHT * 1000) / 10 : 0
  }
  return result
}

// Mise en page réellement affichée : une bande n'est jamais plus petite que son contenu.
// Le contenu passe avant le confort : si les bandes pleines prennent toute la page 1, les colonnes continuent en page 2.
// Seule une bande plus haute qu'une page entière est réduite, et son débordement est signalé.
export function fitLayout(templateId: TemplateId, layout: CvLayout, minimums: Partial<Record<ZoneId, number>>): CvLayout {
  const template = templates[templateId]
  const result = { ...layout }
  const present = bandAxis.filter(([, , flag]) => template[flag])
  for (const [zone, key] of present) result[key] = Math.max(result[key], minimums[zone] ?? 0)
  for (const [, key] of [...present].reverse()) {
    const excess = present.reduce((sum, [, item]) => sum + result[item], 0) - 100
    if (excess <= 0) break
    result[key] = Math.max(3, result[key] - excess)
  }
  return result
}
