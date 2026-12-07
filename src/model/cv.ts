import { blockLabels } from './labels'
import { templates } from './templates'
import type { Basics, Block, BlockType, Cv, CvLayout, CvStatus, TemplateId, VisibleField, ZoneId } from './types'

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

export function createBlock(type: BlockType, zone: ZoneId): Block {
  const base = { id: crypto.randomUUID(), title: blockLabels[type].title, zone, visible: true }
  switch (type) {
    case 'identity': return { ...base, type }
    case 'summary':
    case 'free': return { ...base, type, text: '' }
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
