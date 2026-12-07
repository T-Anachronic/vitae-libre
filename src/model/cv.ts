import { blockLabels } from './labels'
import { templates } from './templates'
import { emptyRichText } from './richText'
import type { Basics, Block, BlockType, Cv, CvLayout, CvStatus, EducationItem, ExperienceItem, ReferenceItem, SimpleItem, TemplateId, VisibleField, ZoneId } from './types'

export type BlockItem = ExperienceItem | EducationItem | SimpleItem | ReferenceItem

export function defaultLayout(templateId: TemplateId): CvLayout {
  const columnSplit: Record<TemplateId, number> = {
    'lateral-gauche': 34,
    'lateral-droite': 66,
    'une-colonne': 50,
    'bandeau-deux-colonnes': 50,
  }
  return { columnSplit: columnSplit[templateId], headerHeight: 25 }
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

export function createBlock(type: BlockType, zone: ZoneId): Block {
  const base = { id: crypto.randomUUID(), title: blockLabels[type].title, zone, visible: true }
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

export function createEmptyCv(name: string): Cv {
  const now = new Date().toISOString()
  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name,
    status: 'en-cours',
    templateId: 'lateral-gauche',
    layout: defaultLayout('lateral-gauche'),
    createdAt: now,
    updatedAt: now,
    basics: emptyBasics(),
    blocks: [createBlock('identity', 'side'), createBlock('summary', 'main')],
  }
}

export function addBlock(cv: Cv, type: BlockType, zone?: ZoneId): Cv {
  const result = copyCv(cv)
  result.blocks.push(createBlock(type, zone ?? templates[cv.templateId].defaultZones[type]))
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
  for (const block of result.blocks) {
    if (!template.zones.some((zone) => zone.id === block.zone)) block.zone = template.fallbackZone
  }
  return result
}

export function setLayout(cv: Cv, partial: Partial<CvLayout>): Cv {
  const { columnSplit = cv.layout.columnSplit, headerHeight = cv.layout.headerHeight } = partial
  if (!Number.isFinite(columnSplit) || !Number.isFinite(headerHeight)) {
    throw new RangeError('Les dimensions doivent être des nombres finis.')
  }
  return {
    ...copyCv(cv),
    layout: {
      columnSplit: Math.min(80, Math.max(20, columnSplit)),
      headerHeight: Math.min(40, Math.max(12, headerHeight)),
    },
  }
}

export function setStatus(cv: Cv, status: CvStatus): Cv {
  return { ...copyCv(cv), status }
}

export function renameCv(cv: Cv, name: string): Cv {
  return { ...copyCv(cv), name }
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
