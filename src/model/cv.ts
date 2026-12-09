import { blockLabels, defaultBlockTitle } from './labels'
import { defaultZoneFor, migrationTemplateId, templateZones, templates } from './templates'
import { emptyRichText, richTextFromPlain, sanitizeRichText } from './richText'
import type { Basics, Block, BlockType, Cv, CvLanguage, CvLayout, CvStatus, EducationItem, ExperienceItem, ReferenceItem, SimpleItem, TemplateId, VisibleField, ZoneId } from './types'

export type BlockItem = ExperienceItem | EducationItem | SimpleItem | ReferenceItem

export function defaultLayout(templateId: TemplateId): CvLayout {
  const { columns, split } = templates[templateId]
  return {
    columnSplit: split ?? (columns === 'side-right' ? 66 : columns === 'two' || columns === 'one' ? 50 : 34),
    // Bandes basses par défaut : chacune grandit jusqu'à son contenu (voir fitLayout), sans espace vide en trop.
    // Une bande vide garde de quoi y glisser un bloc.
    headerHeight: 8,
    topHeight: 6,
    bottomHeight: 10,
    footerHeight: 6,
  }
}

// Minimum ergonomique de la mise en page :
// - une colonne garde au moins un quart de la largeur (une liste de compétences y reste lisible) ;
// - une bande garde au moins 5 % de la hauteur (on peut toujours y glisser un bloc) et au plus 60 % ;
// - les colonnes gardent au moins 30 % de la hauteur de la page 1 pour le contenu principal.
// Le contenu passe toujours avant : une bande pleine s'agrandit jusqu'à son contenu (voir fitLayout).
export const COLUMN_MIN = 25
export const COLUMN_MAX = 75
export const BAND_MIN = 5
export const BAND_MAX = 60
const COLUMNS_MIN_HEIGHT = 30
const bandKeys = [['banner', 'headerHeight'], ['top', 'topHeight'], ['bottom', 'bottomHeight'], ['footer', 'footerHeight']] as const

export function clampLayout(layout: CvLayout, templateId: TemplateId, changed?: keyof CvLayout): CvLayout {
  const template = templates[templateId]
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)))
  const result: CvLayout = {
    columnSplit: clamp(layout.columnSplit, COLUMN_MIN, COLUMN_MAX),
    headerHeight: clamp(layout.headerHeight, BAND_MIN, BAND_MAX),
    topHeight: clamp(layout.topHeight, BAND_MIN, BAND_MAX),
    bottomHeight: clamp(layout.bottomHeight, BAND_MIN, BAND_MAX),
    footerHeight: clamp(layout.footerHeight, BAND_MIN, BAND_MAX),
  }
  // Les bandes présentes dans le modèle ne peuvent pas manger toute la page
  const present = bandKeys.filter(([flag]) => template[flag]).map(([, key]) => key)
  const room = 100 - COLUMNS_MIN_HEIGHT
  // On réduit d'abord la bande qu'on vient de pousser, puis les autres (du bas vers le haut)
  const order = [...(changed && present.includes(changed as typeof present[number]) ? [changed as typeof present[number]] : []),
    ...present.slice().reverse().filter((key) => key !== changed)]
  for (const key of order) {
    const excess = present.reduce((sum, item) => sum + result[item], 0) - room
    if (excess <= 0) break
    result[key] = Math.max(BAND_MIN, result[key] - excess)
  }
  return result
}

function emptyField(): VisibleField {
  return { value: '', visible: true }
}

function emptyBasics(): Basics {
  return {
    name: emptyField(), label: emptyField(), email: emptyField(), phone: emptyField(),
    location: emptyField(), birthDate: emptyField(), drivingLicense: emptyField(),
    linkedin: emptyField(), website: emptyField(), custom: emptyField(),
    photo: { dataUrl: null, visible: true },
  }
}

function copyCv(cv: Cv): Cv {
  return { ...structuredClone(cv), updatedAt: new Date().toISOString() }
}

function findBlockIndex(cv: Cv, blockId: string): number {
  const index = cv.blocks.findIndex((block) => block.id === blockId)
  if (index === -1) throw new Error(`Bloc introuvable : ${blockId}`)
  return index
}

function emptyItem(type: BlockType, id: string): BlockItem {
  switch (type) {
    case 'experience':
    case 'volunteer':
      return { id, position: '', organization: '', location: '', startDate: '', endDate: '', current: false, description: emptyRichText() }
    case 'education':
    case 'certificates':
      return { id, degree: '', institution: '', location: '', startDate: '', endDate: '', description: emptyRichText() }
    case 'skills':
    case 'computerSkills':
    case 'softSkills':
    case 'languages':
    case 'awards':
    case 'interests':
      return { id, name: '', level: '', description: emptyRichText() }
    case 'references':
      return { id, name: '', role: '', contact: '', description: emptyRichText() }
    case 'identity':
    case 'summary':
    case 'free':
      throw new Error(`Type de bloc incompatible avec des éléments : ${type}`)
  }
}

export function createItem(blockType: BlockType): BlockItem {
  return emptyItem(blockType, crypto.randomUUID())
}

function findItems(cv: Cv, blockId: string): { block: Block; items: BlockItem[] } {
  const block = cv.blocks[findBlockIndex(cv, blockId)]
  if (!('items' in block)) throw new Error(`Type de bloc incompatible avec des éléments : ${block.type}`)
  return { block, items: block.items }
}

function findItemIndex(items: BlockItem[], itemId: string): number {
  const index = items.findIndex((item) => item.id === itemId)
  if (index === -1) throw new Error(`Élément introuvable : ${itemId}`)
  return index
}

export function addItem(cv: Cv, blockId: string): Cv {
  const { block } = findItems(cv, blockId)
  const result = copyCv(cv)
  findItems(result, blockId).items.push(createItem(block.type))
  return result
}

export function updateItem(cv: Cv, blockId: string, item: BlockItem): Cv {
  const { block, items } = findItems(cv, blockId)
  const index = findItemIndex(items, item.id)
  const expected = emptyItem(block.type, '')
  const keys = Object.keys(expected) as (keyof BlockItem)[]
  if (Object.keys(item).length !== keys.length || keys.some((key) => typeof item[key] !== typeof expected[key])) {
    throw new Error(`Élément incompatible avec le type de bloc : ${block.type}`)
  }
  const result = copyCv(cv)
  findItems(result, blockId).items[index] = structuredClone(item)
  return result
}

export function removeItem(cv: Cv, blockId: string, itemId: string): Cv {
  const { items } = findItems(cv, blockId)
  const index = findItemIndex(items, itemId)
  const result = copyCv(cv)
  findItems(result, blockId).items.splice(index, 1)
  return result
}

export function duplicateItem(cv: Cv, blockId: string, itemId: string): Cv {
  const { items } = findItems(cv, blockId)
  const index = findItemIndex(items, itemId)
  const result = copyCv(cv)
  const resultItems = findItems(result, blockId).items
  const duplicate = structuredClone(resultItems[index])
  duplicate.id = crypto.randomUUID()
  resultItems.splice(index + 1, 0, duplicate)
  return result
}

export function moveItem(cv: Cv, blockId: string, itemId: string, direction: 'up' | 'down'): Cv {
  const { items } = findItems(cv, blockId)
  const index = findItemIndex(items, itemId)
  const result = copyCv(cv)
  const resultItems = findItems(result, blockId).items
  const target = index + (direction === 'up' ? -1 : 1)
  if (target >= 0 && target < resultItems.length) {
    ;[resultItems[index], resultItems[target]] = [resultItems[target], resultItems[index]]
  }
  return result
}

export function updateBasics(cv: Cv, partialBasics: Partial<Basics>): Cv {
  const result = copyCv(cv)
  result.basics = { ...result.basics, ...structuredClone(partialBasics) }
  return result
}

export function createBlock(type: BlockType, zone: ZoneId, language: CvLanguage = 'fr'): Block {
  const base = { id: crypto.randomUUID(), title: defaultBlockTitle(type, language), zone, visible: true }
  switch (type) {
    case 'identity': return { ...base, type }
    case 'summary':
    case 'free': return { ...base, type, text: emptyRichText() }
    case 'experience':
    case 'volunteer':
    case 'education':
    case 'certificates':
    case 'skills':
    case 'computerSkills':
    case 'softSkills':
    case 'languages':
    case 'awards':
    case 'references':
    case 'interests': return { ...base, type, items: [] }
  }
}

export function createEmptyCv(name: string, templateId: TemplateId, language: CvLanguage): Cv {
  const now = new Date().toISOString()
  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name,
    status: 'en-cours',
    templateId,
    language,
    layout: defaultLayout(templateId),
    createdAt: now,
    updatedAt: now,
    basics: emptyBasics(),
    blocks: [],
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizedText(value: unknown) {
  return typeof value === 'string' ? richTextFromPlain(value) : sanitizeRichText(value)
}

export function normalizeCv(value: unknown): Cv | null {
  if (!record(value) || value.schemaVersion !== 1 || typeof value.id !== 'string' || !value.id.trim() ||
    typeof value.name !== 'string' || !Array.isArray(value.blocks)) return null
  const legacyTemplate = value.templateId
  const templateId = migrationTemplateId(legacyTemplate)
  const template = templates[templateId]
  const statuses: CvStatus[] = ['en-cours', 'termine', 'exporte', 'archive']
  if (value.status !== undefined && !statuses.includes(value.status as CvStatus)) return null
  if (value.language !== undefined && value.language !== 'fr' && value.language !== 'en') return null
  if (value.basics !== undefined && !record(value.basics)) return null
  if (value.layout !== undefined && !record(value.layout)) return null
  const basics = emptyBasics()
  const sourceBasics = record(value.basics) ? value.basics : {}
  for (const key of Object.keys(basics) as (keyof Basics)[]) {
    const source = sourceBasics[key]
    if (source === undefined) continue
    if (!record(source)) return null
    if (key === 'photo') {
      if (source.dataUrl !== undefined && source.dataUrl !== null && typeof source.dataUrl !== 'string') return null
      if (source.visible !== undefined && typeof source.visible !== 'boolean') return null
      basics.photo = { dataUrl: source.dataUrl ?? null, visible: source.visible ?? true }
    } else {
      if (source.value !== undefined && typeof source.value !== 'string') return null
      if (source.visible !== undefined && typeof source.visible !== 'boolean') return null
      basics[key] = { value: source.value ?? '', visible: source.visible ?? true }
    }
  }
  const defaults = defaultLayout(template.id)
  const layout = record(value.layout) ? value.layout : {}
  const columnSplit = layout.columnSplit ?? defaults.columnSplit
  const headerHeight = layout.headerHeight ?? defaults.headerHeight
  const topHeight = layout.topHeight ?? defaults.topHeight
  const bottomHeight = layout.bottomHeight ?? defaults.bottomHeight
  const footerHeight = layout.footerHeight ?? defaults.footerHeight
  if (typeof columnSplit !== 'number' || !Number.isFinite(columnSplit) ||
    typeof headerHeight !== 'number' || !Number.isFinite(headerHeight) ||
    typeof topHeight !== 'number' || !Number.isFinite(topHeight) ||
    typeof bottomHeight !== 'number' || !Number.isFinite(bottomHeight) ||
    typeof footerHeight !== 'number' || !Number.isFinite(footerHeight)) return null
  const ids = new Set<string>()
  const blocks: Block[] = []
  for (const source of value.blocks) {
    if (!record(source) || typeof source.id !== 'string' || !source.id.trim() || ids.has(source.id) ||
      typeof source.type !== 'string' || !Object.hasOwn(blockLabels, source.type)) return null
    ids.add(source.id)
    const type = source.type as BlockType
    let sourceZone = source.zone === undefined ? defaultZoneFor(template, type) : source.zone
    if (legacyTemplate === 'm16' && sourceZone === 'col1') sourceZone = 'main'
    if (legacyTemplate === 'm16' && sourceZone === 'col2') sourceZone = 'side'
    const zone = templateZones(template).some((item) => item.id === sourceZone)
      ? sourceZone
      : defaultZoneFor(template, type)
    if (typeof zone !== 'string' ||
      (source.title !== undefined && typeof source.title !== 'string') ||
      (source.visible !== undefined && typeof source.visible !== 'boolean')) return null
    const block = createBlock(type, zone as ZoneId, value.language ?? 'fr')
    block.id = source.id
    block.title = source.title ?? block.title
    block.visible = source.visible ?? true
    if (block.type === 'summary' || block.type === 'free') block.text = normalizedText(source.text)
    if ('items' in block) {
      if (source.items !== undefined && !Array.isArray(source.items)) return null
      const items: BlockItem[] = []
      for (const item of source.items ?? []) {
        if (!record(item) || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) return null
        ids.add(item.id)
        const result = emptyItem(type, item.id)
        for (const [key, defaultValue] of Object.entries(result)) {
          if (key === 'id') continue
          if (key === 'description') {
            result.description = normalizedText(item.description)
          } else if (item[key] !== undefined) {
            if (typeof item[key] !== typeof defaultValue) return null
            Object.assign(result, { [key]: item[key] })
          }
        }
        items.push(result)
      }
      Object.assign(block, { items })
    }
    blocks.push(block)
  }
  const now = new Date().toISOString()
  const createdAt = value.createdAt ?? now
  const updatedAt = value.updatedAt ?? createdAt
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt)) ||
    typeof updatedAt !== 'string' || !Number.isFinite(Date.parse(updatedAt))) return null
  return {
    schemaVersion: 1, id: value.id, name: value.name, status: (value.status ?? 'en-cours') as CvStatus,
    templateId: template.id, language: value.language ?? 'fr', createdAt, updatedAt, basics, blocks,
    layout: clampLayout({ columnSplit, headerHeight, topHeight, bottomHeight, footerHeight }, template.id),
  }
}

export function addBlock(cv: Cv, type: BlockType, zone?: ZoneId): Cv {
  if (type === 'identity' && cv.blocks.some((block) => block.type === 'identity')) return cv
  const result = copyCv(cv)
  result.blocks.push(createBlock(type, zone ?? defaultZoneFor(templates[cv.templateId], type), cv.language))
  return result
}

export function removeBlock(cv: Cv, blockId: string): Cv {
  const index = findBlockIndex(cv, blockId)
  const result = copyCv(cv)
  result.blocks.splice(index, 1)
  return result
}

export function duplicateBlock(cv: Cv, blockId: string): Cv {
  const index = findBlockIndex(cv, blockId)
  if (cv.blocks[index].type === 'identity') return cv
  const result = copyCv(cv)
  const duplicate = structuredClone(result.blocks[index])
  duplicate.id = crypto.randomUUID()
  if ('items' in duplicate) {
    for (const item of duplicate.items) item.id = crypto.randomUUID()
  }
  result.blocks.splice(index + 1, 0, duplicate)
  return result
}

export function moveBlock(cv: Cv, blockId: string, direction: 'up' | 'down'): Cv {
  const index = findBlockIndex(cv, blockId)
  const result = copyCv(cv)
  const zone = result.blocks[index].zone
  const step = direction === 'up' ? -1 : 1
  let target = index + step
  while (target >= 0 && target < result.blocks.length && result.blocks[target].zone !== zone) target += step
  if (target >= 0 && target < result.blocks.length) {
    ;[result.blocks[index], result.blocks[target]] = [result.blocks[target], result.blocks[index]]
  }
  return result
}

export function moveBlockToZone(cv: Cv, blockId: string, zone: ZoneId, index: number): Cv {
  const sourceIndex = findBlockIndex(cv, blockId)
  const result = copyCv(cv)
  const [block] = result.blocks.splice(sourceIndex, 1)
  const zoneIndices = result.blocks.flatMap((item, position) => item.zone === zone ? [position] : [])
  if (!Number.isInteger(index) || index < 0 || index > zoneIndices.length) {
    throw new RangeError(`Position invalide dans la zone : ${index}`)
  }
  block.zone = zone
  const insertionIndex = index < zoneIndices.length
    ? zoneIndices[index]
    : zoneIndices.length > 0 ? zoneIndices[zoneIndices.length - 1] + 1 : result.blocks.length
  result.blocks.splice(insertionIndex, 0, block)
  return result
}

export function updateBlock(cv: Cv, block: Block): Cv {
  const index = findBlockIndex(cv, block.id)
  const result = copyCv(cv)
  result.blocks[index] = structuredClone(block)
  return result
}

export function setTemplate(cv: Cv, templateId: TemplateId): Cv {
  const result = copyCv(cv)
  const template = templates[templateId]
  result.templateId = templateId
  result.layout = defaultLayout(templateId)
  // En passant à un modèle avec bas en 2 colonnes (n° 28 à 31), chaque bloc va à sa place prévue :
  // résumé en haut, expériences au centre, compétences en bas à gauche, le reste en bas à droite
  const arrangeAll = template.bottomSplit && !templates[cv.templateId].bottomSplit
  for (const block of result.blocks) {
    // L'identité suit toujours la place prévue par le modèle (le nom va dans le bandeau s'il existe)
    if (arrangeAll || block.type === 'identity' || !templateZones(template).some((zone) => zone.id === block.zone)) {
      block.zone = defaultZoneFor(template, block.type)
    }
  }
  return result
}

export function setLayout(cv: Cv, partial: Partial<CvLayout>): Cv {
  const next = { ...cv.layout, ...partial }
  if (Object.values(next).some((value) => !Number.isFinite(value))) {
    throw new RangeError('Les dimensions doivent être des nombres finis.')
  }
  const changed = Object.keys(partial)[0] as keyof CvLayout | undefined
  return { ...copyCv(cv), layout: clampLayout(next, cv.templateId, changed) }
}

export function setStatus(cv: Cv, status: CvStatus): Cv {
  return { ...copyCv(cv), status }
}

export function renameCv(cv: Cv, name: string): Cv {
  return { ...copyCv(cv), name }
}

export function setLanguage(cv: Cv, language: CvLanguage): Cv {
  const result = copyCv(cv)
  result.language = language
  for (const block of result.blocks) {
    if (block.title === defaultBlockTitle(block.type, cv.language)) block.title = defaultBlockTitle(block.type, language)
  }
  return result
}

export function duplicateCv(cv: Cv): Cv {
  const result = copyCv(cv)
  return {
    ...result,
    id: crypto.randomUUID(),
    name: `${cv.name} (copie)`,
    status: 'en-cours',
    createdAt: result.updatedAt,
  }
}

export function duplicateCvInLanguage(cv: Cv, language: CvLanguage): Cv {
  const result = duplicateCv(cv)
  result.name = `${cv.name} (${language.toUpperCase()})`
  for (const block of result.blocks) {
    block.id = crypto.randomUUID()
    if ('items' in block) for (const item of block.items) item.id = crypto.randomUUID()
  }
  return setLanguage(result, language)
}
